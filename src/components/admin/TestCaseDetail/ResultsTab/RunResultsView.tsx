import React from 'react';
import { useRun } from '../../../../hooks/useRun';
import { useRunCells } from '../../../../hooks/useRunCells';
import { useRunEventsSse } from '../../../../hooks/useRunEventsSse';
import { useRerunCell } from '../../../../hooks/useRerunCell';
import { useRerunRun } from '../../../../hooks/useRerunRun';
import { ModelResultRow } from './ModelResultRow';
import { EvalRunStatusENUM } from '@kineticflux/shared-dto/dist/shared/enums/eval-run-status.enum';
import { EvalTypeENUM } from '@kineticflux/shared-dto/dist/shared/enums/eval-type.enum';

const STRINGS = {
  rerunAll: '↻ Re-run all',
  passedOf: 'passed',
  totalCost: 'Total cost:',
  triggeredBy: 'Triggered by:',
  startedAt: 'Started:',
  unknown: 'unknown',
  loading: 'Loading results…',
  waitingForCells: 'Waiting for cells…',
  runStatus: {
    PENDING: 'Pending',
    RUNNING: 'Running',
    COMPLETED: 'Completed',
    FAILED: 'Failed',
  } as Record<string, string>,
  statusColors: {
    PENDING: 'bg-gray-100 text-gray-600',
    RUNNING: 'bg-blue-100 text-blue-700',
    COMPLETED: 'bg-green-100 text-green-700',
    FAILED: 'bg-red-100 text-red-700',
  } as Record<string, string>,
};

function formatCost(cost: number): string {
  return `$${cost.toFixed(4)}`;
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleString();
  } catch {
    return dateStr;
  }
}

function RunHeaderSkeleton() {
  return (
    <div className="rounded-md border border-gray-200 bg-gray-50 px-4 py-4 animate-pulse">
      <div className="h-4 bg-gray-200 rounded w-1/3 mb-2" />
      <div className="h-3 bg-gray-200 rounded w-1/4" />
    </div>
  );
}

function CellSkeleton() {
  return (
    <div className="rounded-md border border-gray-200 px-4 py-3 animate-pulse">
      <div className="flex items-center gap-3">
        <div className="flex-1 h-4 bg-gray-200 rounded" />
        <div className="h-5 w-16 bg-gray-200 rounded-full" />
      </div>
    </div>
  );
}

export interface RunResultsViewProps {
  runId: string;
  testCaseId: string;
  onRerunAll?: (newRunId: string) => void;
}

export function RunResultsView({ runId, testCaseId, onRerunAll }: RunResultsViewProps) {
  const { data: run, isLoading: runLoading } = useRun(runId);
  const { data: cellsResp, isLoading: cellsLoading } = useRunCells(runId);

  // Subscribe to SSE only while the run is active. When a per-cell rerun flips
  // the run from COMPLETED back to RUNNING, this re-mounts the connection so
  // live worker events resume without a manual page refresh.
  const sseEnabled =
    run?.status === EvalRunStatusENUM.RUNNING || run?.status === EvalRunStatusENUM.PENDING;
  useRunEventsSse(runId, sseEnabled);

  const rerunCellMutation = useRerunCell();
  const rerunRunMutation = useRerunRun();

  const cells = cellsResp?.items ?? [];
  const snapshot = run?.testCaseSnapshot as { expectedJson?: unknown; evalType?: EvalTypeENUM } | null | undefined;
  const expectedJson = snapshot?.expectedJson ?? null;
  const evalType: EvalTypeENUM = snapshot?.evalType ?? EvalTypeENUM.JSON_EXACT;

  const handleRerunAll = async () => {
    const result = await rerunRunMutation.mutateAsync({ testCaseId });
    onRerunAll?.(result.runId);
  };

  if (runLoading) return <div data-testid="results-tab"><RunHeaderSkeleton /></div>;

  if (!run) {
    return (
      <div data-testid="results-tab" className="flex items-center justify-center py-12 text-gray-400 text-sm">
        {STRINGS.loading}
      </div>
    );
  }

  const statusLabel = STRINGS.runStatus[run.status] ?? run.status;
  const statusColor = STRINGS.statusColors[run.status] ?? 'bg-gray-100 text-gray-600';
  const isRunning = run.status === EvalRunStatusENUM.RUNNING || run.status === EvalRunStatusENUM.PENDING;

  return (
    <div data-testid="results-tab" className="space-y-4">
      {/* Run header card */}
      <div className="rounded-md border border-gray-200 bg-white px-4 py-4">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            {/* Status + counts */}
            <div className="flex items-center gap-3">
              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${statusColor}`}>
                {isRunning && (
                  <span className="mr-1 inline-block h-2 w-2 rounded-full bg-blue-500 animate-ping" aria-hidden="true" />
                )}
                {statusLabel}
              </span>
              <span className="text-sm text-gray-600" aria-live="polite">
                <strong>{run.passedCells}</strong>/{run.totalCells} {STRINGS.passedOf}
              </span>
              {run.failedCells > 0 && (
                <span className="text-xs text-red-600">{run.failedCells} failed</span>
              )}
              {run.erroredCells > 0 && (
                <span className="text-xs text-yellow-600">{run.erroredCells} errored</span>
              )}
            </div>

            {/* Metadata */}
            <div className="flex items-center gap-4 text-xs text-gray-400">
              <span>
                {STRINGS.totalCost}{' '}
                <strong className="text-gray-600">{formatCost(run.totalCostUsd)}</strong>
              </span>
              <span>
                {STRINGS.startedAt} {formatDate(run.startedAt)}
              </span>
              {run.triggeredByUserId && (
                <span>
                  {STRINGS.triggeredBy} {run.triggeredByUserId}
                </span>
              )}
            </div>
          </div>

          {/* Re-run all button */}
          <button
            type="button"
            onClick={handleRerunAll}
            disabled={rerunRunMutation.isPending || isRunning}
            aria-label={STRINGS.rerunAll}
            className="flex-shrink-0 rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-blue-500"
          >
            {STRINGS.rerunAll}
          </button>
        </div>
      </div>

      {/* Cell rows */}
      {cellsLoading ? (
        <div className="space-y-2">
          <CellSkeleton />
          <CellSkeleton />
        </div>
      ) : cells.length === 0 ? (
        <div className="flex items-center justify-center py-8 text-gray-400 text-sm">
          {STRINGS.waitingForCells}
        </div>
      ) : (
        <div className="space-y-2">
          {cells.map((cell) => (
            <ModelResultRow
              key={cell.id}
              cell={cell}
              expectedJson={expectedJson}
              evalType={evalType}
              onRerun={() =>
                rerunCellMutation.mutate({ runId, cellId: cell.id })
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
