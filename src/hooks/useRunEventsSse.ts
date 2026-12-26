import { useEffect, useLayoutEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  EventStreamContentType,
  fetchEventSource,
} from '@microsoft/fetch-event-source';
import type { RunDTO } from '@redbricksoftware/eval-svc-sdk/types';
import type { RunCellDTO } from '@redbricksoftware/eval-svc-sdk/types';
import { useEvalSvc } from '../provider/evalSvcContext';
import { scrubError } from '../errors/scrubError';
import { cacheKeys } from './cacheKeys';

/**
 * Thrown to tell fetchEventSource to STOP retrying. The library retries on any
 * onerror that returns (or throws a non-FatalError); throwing this signals a
 * non-recoverable condition (auth failure, wrong content-type) where retrying
 * is pointless.
 */
class SseFatalError extends Error {}

/** Base reconnect backoff for transient errors (ms), doubled for each further attempt up to the maximum. */
const SSE_RETRY_MS = 2000;
const SSE_RETRY_MAX_MS = 30_000;
/** A stream that was open for this long worked. The waits begin again at the shortest. */
const SSE_STABLE_MS = 10_000;
/** What a timer can hold: with more it goes off at once. */
const MAX_TIMER_MS = 2 ** 31 - 1;

/** The service is away or full for a moment: the stream comes back later. */
const isRetriableStatus = (status: number) => status === 408 || status === 429 || status >= 500;

/**
 * Trailing-debounce window for coalescing cell.completed cache invalidations
 * (EVALUI-PERF-001). Staggered model completions each arrive as a separate SSE
 * message React Query can't batch on its own; without this, a run with K
 * models issues up to K full GET /runs/:id/cells refetches. Collapsing bursts
 * that land within this window into one trailing refetch keeps the cache
 * fresh within ~1 tick of the last completion instead of after every single one.
 */
const CELLS_INVALIDATE_COALESCE_MS = 200;

interface RunCellsCache {
  items: RunCellDTO[];
  nextCursor: string | null;
}

interface CellStatusEvent {
  type: 'cell.status';
  cellId: string;
  status: RunCellDTO['status'];
}

interface CellCompletedEvent {
  type: 'cell.completed';
  cellId: string;
  status: RunCellDTO['status'];
  passedDelta?: number;
  failedDelta?: number;
  erroredDelta?: number;
  costDelta?: number;
}

interface RunCompletedEvent {
  type: 'run.completed';
  status: RunDTO['status'];
}

/**
 * First frame on (re)subscribe to an IN-PROGRESS run. eval-svc emits it from
 * buildSnapshot so the client can prime the run-header counters immediately
 * rather than waiting for the next cell.completed delta. (A terminal run is sent
 * as run.completed instead.)
 */
interface RunSnapshotEvent {
  type: 'run.snapshot';
  runId: string;
  status: RunDTO['status'];
  totalCells: number;
  completedCells: number;
  passedCells: number;
  failedCells: number;
  erroredCells: number;
  totalCostUsd: number;
}

type SseEvent =
  | CellStatusEvent
  | CellCompletedEvent
  | RunCompletedEvent
  | RunSnapshotEvent;

/**
 * Opens an SSE stream for a run and patches the TanStack Query cache in real time.
 * - `cell.status` → updates the matching cell's status in the cells cache
 * - `cell.completed` → updates cell + increments run counters
 * - `run.completed` → updates run status + closes the stream
 * Cleanup on unmount aborts the fetch.
 *
 * Pass `enabled=false` once the run reaches a terminal status. When it flips back
 * to true (e.g. a per-cell rerun resets the run to RUNNING), the effect re-fires
 * and opens a fresh SSE connection — the server closes the prior stream on
 * `run.completed` so a new subscribe is required to resume live updates.
 */
export function useRunEventsSse(runId: string | null | undefined, enabled = true) {
  const { config } = useEvalSvc();
  const qc = useQueryClient();
  const abortRef = useRef<AbortController | null>(null);
  // Keep auth in a ref so we always read the latest without triggering
  // reconnects on every render (getHeaders is often a fresh closure each time).
  const authRef = useRef(config.auth);
  // …but a genuine auth-MODE switch (cookie <-> header) must reconnect so the
  // next request uses the right credentials path. A stable string signature in
  // the deps reconnects on a real mode change without reconnecting on every
  // new getHeaders closure.
  const authSignature = config.auth.mode;
  // Sync the ref after every render (outside the SSE effect) via useLayoutEffect
  // so the effect always reads the current auth without including it in deps.
  useLayoutEffect(() => {
    authRef.current = config.auth;
  });

  useEffect(() => {
    if (!runId || !enabled) {
      return;
    }

    const ctrl = new AbortController();
    abortRef.current = ctrl;

    // Strip any trailing slash on baseURL so the SSE path matches axios's own
    // baseURL+path join (a trailing-slash baseURL would otherwise yield a
    // double slash here, EVALUI-ARCH-004). encodeURIComponent the runId so a
    // crafted id can't smuggle extra path/query segments (EVALUI-SEC-002).
    const url = `${config.baseURL.replace(/\/+$/, '')}/runs/${encodeURIComponent(runId)}/events`;

    // Bound the header-mode token-refresh reconnects so a host whose getHeaders
    // keeps returning an expired/invalid token can't spin forever (finding 02-F4).
    let tokenRefreshReconnects = 0;
    const MAX_TOKEN_REFRESH_RECONNECTS = 2;

    // EVALUI-PERF-001: coalesce bursts of cell.completed invalidations into one
    // trailing refetch instead of one GET /runs/:id/cells per cell.
    let cellsInvalidateTimer: ReturnType<typeof setTimeout> | null = null;
    const scheduleCellsInvalidate = () => {
      if (cellsInvalidateTimer !== null) return;
      cellsInvalidateTimer = setTimeout(() => {
        cellsInvalidateTimer = null;
        void qc.invalidateQueries({ queryKey: cacheKeys.runs.cells(runId) });
      }, CELLS_INVALIDATE_COALESCE_MS);
    };
    const cancelCellsInvalidate = () => {
      if (cellsInvalidateTimer !== null) {
        clearTimeout(cellsInvalidateTimer);
        cellsInvalidateTimer = null;
      }
    };

    // A new connection of our own, with headers of that moment. Not the library's retry, which
    // repeats the old ones after a wait that never grows, and does not retry a stream that ended.
    let attempts = 0;
    let openedAt: number | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    const reconnectLater = (atLeastMs = 0) => {
      if (ctrl.signal.aborted || reconnectTimer !== null) return;
      // Only time tells a good stream from one that breaks off again and again: both begin with
      // events. (eval-svc-ui-928-02, svc-050-02)
      if (openedAt !== null && Date.now() - openedAt >= SSE_STABLE_MS) attempts = 0;
      openedAt = null;
      const delay = Math.min(Math.max(atLeastMs, Math.min(SSE_RETRY_MS * 2 ** attempts, SSE_RETRY_MAX_MS)), MAX_TIMER_MS);
      attempts += 1;
      reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        start();
      }, delay);
    };

    // Kick off the SSE connection. For header mode we resolve the auth headers
    // first so the initial (and every reconnect) request is authenticated with a
    // FRESHLY resolved token — fetchEventSource's own internal retry loop reuses
    // the headers captured at the start of each fetchEventSource() call, so for a
    // long-lived run whose access token expires mid-stream we must re-resolve and
    // re-open ourselves rather than let the library replay a stale token (02-F4).
    const connect = async () => {
      const auth = authRef.current;
      const isHeader = auth.mode === 'header';
      const extraHeaders: Record<string, string> = isHeader
        ? await auth.getHeaders()
        : {};
      if (ctrl.signal.aborted) return;

      fetchEventSource(url, {
        credentials: isHeader ? 'same-origin' : 'include',
        headers: extraHeaders,
        signal: ctrl.signal,
        onopen: async (response) => {
          const contentType = response.headers.get('content-type');
          // Auth/permission failures from the library's internal reconnect replay
          // a stale token. In header mode, try re-resolving the token and
          // re-opening a fresh connection before giving up — the host may have
          // refreshed it (02-F4). A 403 (genuine permission denial) is not a
          // token-staleness case, so only retry on 401.
          if (
            response.status === 401 &&
            isHeader &&
            !ctrl.signal.aborted &&
            tokenRefreshReconnects < MAX_TOKEN_REFRESH_RECONNECTS
          ) {
            tokenRefreshReconnects += 1;
            // Throw fatal to stop THIS fetchEventSource loop (which holds the
            // stale headers), then re-open with freshly resolved headers.
            void Promise.resolve().then(() => {
              if (!ctrl.signal.aborted) {
                start();
              }
            });
            throw new SseFatalError(`SSE 401 — re-resolving header-mode token (attempt ${tokenRefreshReconnects})`);
          }
          // Auth/permission failures are not recoverable — stop retrying.
          if (response.status === 401 || response.status === 403) {
            throw new SseFatalError(`SSE auth failed (${response.status})`);
          }
          // eval-svc or the proxy is restarting, or has too many streams (eval-svc-ui-004-03).
          if (isRetriableStatus(response.status)) {
            reconnectLater((Number(response.headers.get('retry-after')) || 0) * 1000);
            throw new SseFatalError(`SSE unavailable (${response.status}), reconnecting`);
          }
          // A 200 that is NOT an event stream means we hit a proxy error page,
          // an HTML login redirect, or a misrouted JSON endpoint. Retrying that
          // would spin forever — treat it as fatal so the caller sees a clear
          // failure instead of a silently dead stream.
          if (!response.ok || !contentType?.includes(EventStreamContentType)) {
            throw new SseFatalError(
              `SSE expected ${EventStreamContentType}, got status=${response.status} contentType=${contentType ?? 'null'}`,
            );
          }
          tokenRefreshReconnects = 0;
          openedAt = Date.now();
          // Self-heal pre-subscribe race: eval-svc publishes cell.status to the
          // run's rxjs Subject ~ms after addCellAndRun returns, while the
          // browser is still negotiating this fetch. Publishes with no
          // subscriber are silently dropped (hasSubject=false delivered=false
          // in the eval-svc [SSE] logs). For a fast Ollama call the
          // subsequent cell.completed event papers over it; for a 13s LLM call
          // the row would otherwise stay on Pending for the entire duration.
          // Refetching cells the moment our SSE connection is live picks up
          // any status already on the server.
          void qc.invalidateQueries({ queryKey: cacheKeys.runs.cells(runId) });
        },
        onmessage(ev) {
          if (!ev.data) {
            return;
          }
          let event: SseEvent | null;
          try {
            event = JSON.parse(ev.data) as SseEvent | null;
          } catch (e) {
            console.warn(
              `[SSE] onmessage JSON parse fail runId=${runId} data=${ev.data}`,
              e,
            );
            return;
          }

          if (event === null) return;

          if (event.type === 'run.snapshot') {
            // Prime the run-header counters immediately on (re)subscribe so the
            // window between connect and the next cell.completed delta doesn't
            // show stale counts (finding 02-F2). Only seed an already-cached run
            // row — if useRun hasn't populated it yet, its own fetch is canonical.
            patchRunSnapshot(qc, runId, event);
          } else if (event.type === 'cell.status') {
            patchCellStatus(qc, runId, event.cellId, event.status);
          } else if (event.type === 'cell.completed') {
            // Flip the status pill immediately for snappy UI,
            patchCellStatus(qc, runId, event.cellId, event.status);
            patchRunCounters(qc, runId, event);
            // …then invalidate (coalesced — EVALUI-PERF-001) so React Query
            // refetches the full cell record (judgeVerdict, diffSummary,
            // capturedJson, capturedOutput, latencyMs, tokensIn/Out, costUsd,
            // errorCode/Message) — the SSE payload only carries the headline
            // status + deltas. Staggered completions within
            // CELLS_INVALIDATE_COALESCE_MS of each other collapse into a
            // single refetch instead of one per cell.
            scheduleCellsInvalidate();
          } else if (event.type === 'run.completed') {
            // A pending coalesced refetch is about to be superseded by the
            // unconditional invalidate below — drop it rather than let it fire
            // a redundant extra request right after.
            cancelCellsInvalidate();
            patchRunStatus(qc, runId, event.status);
            // Force-refetch the run row to pick up the canonical counters
            // rebuilt by finalize() in the eval-svc finalize worker. The
            // incremental deltas applied by patchRunCounters during cell.completed
            // only reflect the current run lifecycle (addCellAndRun zero'd the
            // counters on the server before the new cell ran) — they do NOT
            // include the prior terminal cells. Without this refetch, the
            // header counts read e.g. "0/6 passed 1 failed" forever, even when
            // the DB has the correct "0/6 passed 6 failed". Verified during
            // the 2026-05-23 smoke (smallthinker + deepseek-coder reruns).
            void qc.invalidateQueries({
              queryKey: cacheKeys.runs.one(runId),
            });
            // Run-level final invalidation in case any cell.completed events
            // were missed before the SSE was subscribed (server publishes to
            // the subject only if a subscriber exists — early events get
            // dropped during the brief client connect window).
            void qc.invalidateQueries({
              queryKey: cacheKeys.runs.cells(runId),
            });
            // Terminal: the list-page LastResultBadge derives from the test case's
            // latest run, so refresh the parent list too — patching only the run's own
            // queries leaves the badge stale (SSE terminal event → invalidate parent).
            void qc.invalidateQueries({ queryKey: cacheKeys.testCases.all });
            ctrl.abort();
          }
        },
        onclose() {
          // Without run.completed (which aborts) the run goes on: the server ends every stream
          // after some minutes, and counts on a new one (eval-svc-ui-004-01).
          reconnectLater();
        },
        onerror(err) {
          // fetchEventSource re-throws on abort; silence that case.
          if (ctrl.signal.aborted) {
            return;
          }
          // Fatal conditions surfaced from onopen (auth failure, wrong
          // content-type) must stop the retry loop — rethrow so
          // fetchEventSource gives up.
          if (err instanceof SseFatalError) {
            console.warn(`[SSE] fatal, not retrying runId=${runId}`, scrubError(err));
            throw err;
          }
          // Everything else (a transient network blip, the server briefly
          // unavailable) is recoverable, so a single dropped packet does not
          // kill live updates for the rest of the run. Throwing ends the loop
          // of the library, and we connect again ourselves.
          console.warn(`[SSE] transient error, retrying runId=${runId}`, scrubError(err));
          reconnectLater();
          throw err;
        },
      }).catch(() => {
        // fetchEventSource rejects on a fatal error or abort; both are already
        // handled in onerror / the abort path, so swallow the rejection here.
      });
    };

    const start = () => {
      connect().catch((err) => {
        console.warn(`[SSE] connect() rejected runId=${runId}`, scrubError(err));
        reconnectLater();
      });
    };
    start();

    return () => {
      ctrl.abort();
      if (reconnectTimer !== null) clearTimeout(reconnectTimer);
      cancelCellsInvalidate();
    };
  }, [runId, enabled, config.baseURL, authSignature, qc]);
}

function patchCellStatus(
  qc: ReturnType<typeof useQueryClient>,
  runId: string,
  cellId: string,
  status: RunCellDTO['status'],
) {
  // useRunCells appends a params object to the key: [...cacheKeys.runs.cells(runId), params].
  // TanStack Query v5 setQueryData is exact-key match, so we must iterate every cached
  // entry whose key starts with the base cells key to cover all active subscriptions.
  qc.getQueryCache().findAll({ queryKey: cacheKeys.runs.cells(runId) }).forEach((entry) => {
    qc.setQueryData<RunCellsCache>(entry.queryKey, (prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        items: prev.items.map((c) => (c.id === cellId ? { ...c, status } : c)),
      };
    });
  });
}

function patchRunCounters(
  qc: ReturnType<typeof useQueryClient>,
  runId: string,
  event: CellCompletedEvent,
) {
  qc.setQueryData<RunDTO>(cacheKeys.runs.one(runId), (prev) => {
    if (!prev) return prev;
    return {
      ...prev,
      passedCells: prev.passedCells + (event.passedDelta ?? 0),
      failedCells: prev.failedCells + (event.failedDelta ?? 0),
      erroredCells: prev.erroredCells + (event.erroredDelta ?? 0),
      totalCostUsd: prev.totalCostUsd + (event.costDelta ?? 0),
      completedCells: prev.completedCells + 1,
    };
  });
}

function patchRunStatus(
  qc: ReturnType<typeof useQueryClient>,
  runId: string,
  status: RunDTO['status'],
) {
  qc.setQueryData<RunDTO>(cacheKeys.runs.one(runId), (prev) => {
    if (!prev) return prev;
    return { ...prev, status };
  });
}

function patchRunSnapshot(
  qc: ReturnType<typeof useQueryClient>,
  runId: string,
  snapshot: RunSnapshotEvent,
) {
  // Seed the absolute counter values from the server snapshot (not deltas), so a
  // mid-run (re)subscribe shows correct counts before the next delta arrives.
  qc.setQueryData<RunDTO>(cacheKeys.runs.one(runId), (prev) => {
    if (!prev) return prev;
    return {
      ...prev,
      status: snapshot.status,
      totalCells: snapshot.totalCells,
      completedCells: snapshot.completedCells,
      passedCells: snapshot.passedCells,
      failedCells: snapshot.failedCells,
      erroredCells: snapshot.erroredCells,
      totalCostUsd: snapshot.totalCostUsd,
    };
  });
}
