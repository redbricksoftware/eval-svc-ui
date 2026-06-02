import { useEffect, useLayoutEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  EventStreamContentType,
  fetchEventSource,
} from '@microsoft/fetch-event-source';
import type { RunDTO } from '@kineticflux/shared-dto/eval/run.dto';
import type { RunCellDTO } from '@kineticflux/shared-dto/eval/run-cell.dto';
import { useEvalSvc } from '../provider/evalSvcContext';
import { cacheKeys } from './cacheKeys';

/**
 * Thrown to tell fetchEventSource to STOP retrying. The library retries on any
 * onerror that returns (or throws a non-FatalError); throwing this signals a
 * non-recoverable condition (auth failure, wrong content-type) where retrying
 * is pointless.
 */
class SseFatalError extends Error {}

/** Base reconnect backoff for transient errors (ms). */
const SSE_RETRY_MS = 2000;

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

type SseEvent = CellStatusEvent | CellCompletedEvent | RunCompletedEvent;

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
      console.debug(`[SSE] effect skip runId=${runId ?? 'null'} enabled=${enabled}`);
      return;
    }

    const ctrl = new AbortController();
    abortRef.current = ctrl;

    const url = `${config.baseURL}/runs/${runId}/events`;
    console.debug(`[SSE] effect open runId=${runId} url=${url}`);

    // Kick off the SSE connection. For header mode we resolve the auth headers
    // first so the initial request is authenticated.
    const connect = async () => {
      const auth = authRef.current;
      const extraHeaders: Record<string, string> = auth.mode === 'header'
        ? await auth.getHeaders()
        : {};
      const isHeader = auth.mode === 'header';

      fetchEventSource(url, {
        credentials: isHeader ? 'same-origin' : 'include',
        headers: extraHeaders,
        signal: ctrl.signal,
        onopen: async (response) => {
          console.debug(
            `[SSE] onopen runId=${runId} status=${response.status} contentType=${response.headers.get('content-type') ?? 'null'}`,
          );
          const contentType = response.headers.get('content-type');
          // Auth/permission failures are not recoverable — stop retrying.
          if (response.status === 401 || response.status === 403) {
            throw new SseFatalError(`SSE auth failed (${response.status})`);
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
            console.debug(`[SSE] onmessage empty runId=${runId} event=${ev.event}`);
            return;
          }
          let event: SseEvent;
          try {
            event = JSON.parse(ev.data) as SseEvent;
          } catch (e) {
            console.warn(
              `[SSE] onmessage JSON parse fail runId=${runId} data=${ev.data}`,
              e,
            );
            return;
          }
          console.debug(`[SSE] onmessage runId=${runId} type=${event.type}`);

          if (event.type === 'cell.status') {
            patchCellStatus(qc, runId, event.cellId, event.status);
          } else if (event.type === 'cell.completed') {
            // Flip the status pill immediately for snappy UI,
            patchCellStatus(qc, runId, event.cellId, event.status);
            patchRunCounters(qc, runId, event);
            // …then invalidate so React Query refetches the full cell record
            // (judgeVerdict, diffSummary, capturedJson, capturedOutput,
            // latencyMs, tokensIn/Out, costUsd, errorCode/Message) — the SSE
            // payload only carries the headline status + deltas.
            void qc.invalidateQueries({
              queryKey: cacheKeys.runs.cells(runId),
            });
          } else if (event.type === 'run.completed') {
            console.debug(
              `[SSE] run.completed processing runId=${runId} status=${event.status}`,
            );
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
          console.debug(`[SSE] onclose runId=${runId} aborted=${ctrl.signal.aborted}`);
        },
        onerror(err) {
          // fetchEventSource re-throws on abort; silence that case.
          if (ctrl.signal.aborted) {
            console.debug(`[SSE] onerror after abort runId=${runId}`);
            return;
          }
          // Fatal conditions surfaced from onopen (auth failure, wrong
          // content-type) must stop the retry loop — rethrow so
          // fetchEventSource gives up.
          if (err instanceof SseFatalError) {
            console.warn(`[SSE] fatal, not retrying runId=${runId}`, err);
            throw err;
          }
          // Everything else (a transient network blip, the server briefly
          // unavailable) is recoverable. Returning a delay (instead of
          // throwing) tells fetchEventSource to reconnect after the backoff,
          // so a single dropped packet no longer kills live updates for the
          // rest of the run.
          console.warn(`[SSE] transient error, retrying runId=${runId}`, err);
          return SSE_RETRY_MS;
        },
      }).catch((err) => {
        console.debug(`[SSE] fetchEventSource promise rejected runId=${runId}`, err);
      });
    };

    connect().catch((err) => {
      console.warn(`[SSE] connect() rejected runId=${runId}`, err);
    });

    return () => {
      console.debug(`[SSE] effect cleanup abort runId=${runId}`);
      ctrl.abort();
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
