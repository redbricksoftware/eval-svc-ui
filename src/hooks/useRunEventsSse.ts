import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { fetchEventSource } from '@microsoft/fetch-event-source';
import type { RunDTO } from '@kineticflux/shared-dto/dist/eval/run.dto';
import type { RunCellDTO } from '@kineticflux/shared-dto/dist/eval/run-cell.dto';
import { useEvalSvc } from '../provider/EvalSvcProvider';
import { cacheKeys } from './cacheKeys';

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
 */
export function useRunEventsSse(runId: string | null | undefined) {
  const { config } = useEvalSvc();
  const qc = useQueryClient();
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!runId) return;

    const ctrl = new AbortController();
    abortRef.current = ctrl;

    const url = `${config.baseUrl}/runs/${runId}/events`;

    fetchEventSource(url, {
      credentials: config.auth.mode === 'cookie' ? 'include' : 'same-origin',
      signal: ctrl.signal,
      onmessage(ev) {
        if (!ev.data) return;
        let event: SseEvent;
        try {
          event = JSON.parse(ev.data) as SseEvent;
        } catch {
          return;
        }

        if (event.type === 'cell.status') {
          patchCellStatus(qc, runId, event.cellId, event.status);
        } else if (event.type === 'cell.completed') {
          patchCellStatus(qc, runId, event.cellId, event.status);
          patchRunCounters(qc, runId, event);
        } else if (event.type === 'run.completed') {
          patchRunStatus(qc, runId, event.status);
          ctrl.abort();
        }
      },
      onerror(err) {
        // fetchEventSource re-throws on abort; silence that case.
        if (ctrl.signal.aborted) return;
        throw err;
      },
    }).catch(() => {
      // swallow — error already handled by onerror or it's an abort
    });

    return () => {
      ctrl.abort();
    };
  }, [runId, config.baseUrl, config.auth.mode, qc]);
}

function patchCellStatus(
  qc: ReturnType<typeof useQueryClient>,
  runId: string,
  cellId: string,
  status: RunCellDTO['status'],
) {
  qc.setQueryData<RunCellsCache>(cacheKeys.runs.cells(runId), (prev) => {
    if (!prev) return prev;
    return {
      ...prev,
      items: prev.items.map((c) => (c.id === cellId ? { ...c, status } : c)),
    };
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
