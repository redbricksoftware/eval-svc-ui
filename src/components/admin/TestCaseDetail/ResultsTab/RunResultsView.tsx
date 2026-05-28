import React from 'react';
import { z } from 'zod';
import { useRun } from '../../../../hooks/useRun';
import { useRunCells } from '../../../../hooks/useRunCells';
import { useRunEventsSse } from '../../../../hooks/useRunEventsSse';
import { useRerunCell } from '../../../../hooks/useRerunCell';
import { useRerunRun } from '../../../../hooks/useRerunRun';
import { useTestCase } from '../../../../hooks/useTestCase';
import { useAddCellAndRun } from '../../../../hooks/useAddCellAndRun';
import { useLatestRunForTestCase } from '../../../../hooks/useLatestRunForTestCase';
import { parseEvalSvcError } from '../../../../errors/parseEvalSvcError';
import { ModelResultRow } from './ModelResultRow';
import { EvalRunStatusENUM } from '@kineticflux/shared-dto/enums/eval-run-status.enum';
import { EvalRunCellStatusENUM } from '@kineticflux/shared-dto/enums/eval-run-cell-status.enum';
import { EvalTypeENUM } from '@kineticflux/shared-dto/enums/eval-type.enum';
import type { EvalProviderENUM } from '@kineticflux/shared-dto/enums/eval-provider.enum';
import type { RunCellDTO } from '@kineticflux/shared-dto/eval/run-cell.dto';

const STRINGS = {
  rerunAll: '↻ Re-run all',
  runAll: '▶ Run all',
  runRow: '↻ Run',
  passedOf: 'passed',
  totalCost: 'Total cost:',
  triggeredBy: 'Triggered by:',
  startedAt: 'Started:',
  unknown: 'unknown',
  loading: 'Loading results…',
  waitingForCells: 'Waiting for cells…',
  notYetTested: 'Not yet tested',
  notYetTestedHistoricalHint: 'Add this model and re-run to test it.',
  errorModelNotInConfig: 'Save the model first, then Run.',
  errorDuplicateCell: 'That model already has a cell on this run.',
  errorGeneric: 'Could not start the run. Try again.',
  providerLabels: {
    ANTHROPIC: 'Anthropic',
    OPENAI: 'OpenAI',
    GEMINI: 'Gemini',
    OLLAMA: 'Ollama',
  } as Record<string, string>,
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

// run.testCaseSnapshot is typed `unknown` in shared-dto (it's a frozen JSON
// blob of the test case as it existed at run time). Validate the two fields we
// actually read at this boundary instead of an unchecked `as` cast — a
// malformed/legacy snapshot then degrades gracefully to safe defaults
// (expectedJson=null, evalType=JSON_EXACT) rather than rendering against
// arbitrary shapes. `.passthrough()`/loose so extra snapshot fields are kept
// without failing validation; unknown evalType values fall back via .catch().
const snapshotSchema = z
  .object({
    expectedJson: z.unknown().nullish(),
    evalType: z.nativeEnum(EvalTypeENUM).catch(EvalTypeENUM.JSON_EXACT),
  })
  .partial()
  .loose();

interface ParsedSnapshot {
  expectedJson: unknown;
  evalType: EvalTypeENUM;
}

export function parseTestCaseSnapshot(raw: unknown): ParsedSnapshot {
  const result = snapshotSchema.safeParse(raw);
  if (!result.success) {
    return { expectedJson: null, evalType: EvalTypeENUM.JSON_EXACT };
  }
  return {
    expectedJson: result.data.expectedJson ?? null,
    evalType: result.data.evalType ?? EvalTypeENUM.JSON_EXACT,
  };
}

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
  // testCase.models is the source of truth for "which models should appear
  // in the Results list" so newly-added models surface immediately instead
  // of waiting for the next run. The run's cells fill in actual results
  // where available; any model in the config without a matching cell renders
  // as a "Not yet tested" placeholder row.
  const { data: testCase } = useTestCase(testCaseId);

  // Subscribe to SSE while the run is active. When a per-cell rerun flips the
  // run from COMPLETED back to RUNNING, this re-mounts the connection so live
  // worker events resume without a manual page refresh.
  //
  // Subscribe EAGERLY while the run query is still loading (status unknown):
  // the worker can publish cell.status within ms of the run being created, and
  // eval-svc drops publishes that have no live subscriber. Waiting for the run
  // query to resolve before opening the stream leaves a window where those
  // early events are lost and a 13s cell sticks on "Pending". A terminal run
  // (COMPLETED/FAILED/etc.) has no more events, so we do NOT subscribe then.
  const sseEnabled =
    runLoading ||
    run?.status === EvalRunStatusENUM.RUNNING ||
    run?.status === EvalRunStatusENUM.PENDING;
  useRunEventsSse(runId, sseEnabled);

  const rerunCellMutation = useRerunCell();
  const rerunRunMutation = useRerunRun();

  const { data: latestRun } = useLatestRunForTestCase(testCaseId);
  // While the latest-run query is loading (data === undefined), default to
  // historical (no Run button) — prevents a transient flash of a mutable-looking
  // button on a historical run during initial paint.
  const isLatest = latestRun?.id === runId;

  const cells = cellsResp?.items ?? [];

  // isFreshRun: run exists, no cells completed yet, and all cells are still
  // PENDING. The cells.length > 0 guard prevents the loading state (empty
  // array before cells query resolves) from triggering the "fresh" label.
  const isFreshRun =
    run !== undefined &&
    run.completedCells === 0 &&
    cells.length > 0 &&
    cells.every((c) => c.status === EvalRunCellStatusENUM.PENDING);

  // Zod-validate the frozen snapshot at this boundary (it's `unknown` in the
  // DTO) rather than trusting an `as` cast.
  const { expectedJson, evalType } = parseTestCaseSnapshot(run?.testCaseSnapshot);

  // Build the row list: every currently-configured model in testCase.models
  // plus any cells the run produced that aren't in the current config (e.g.
  // a model was removed from the test case after the run kicked off). Each
  // row is either a real RunCellDTO or a synthesized placeholder marked
  // `placeholder: true`.
  const mergedRows = buildMergedRows(testCase?.models ?? null, cells);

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

          {/* Re-run all / Run all button */}
          <button
            type="button"
            onClick={handleRerunAll}
            disabled={rerunRunMutation.isPending || isRunning}
            aria-label={isFreshRun ? STRINGS.runAll : STRINGS.rerunAll}
            className="flex-shrink-0 cursor-pointer rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-blue-500"
          >
            {isFreshRun ? STRINGS.runAll : STRINGS.rerunAll}
          </button>
        </div>
      </div>

      {/* Cell rows */}
      {cellsLoading ? (
        <div className="space-y-2">
          <CellSkeleton />
          <CellSkeleton />
        </div>
      ) : mergedRows.length === 0 ? (
        <div className="flex items-center justify-center py-8 text-gray-400 text-sm">
          {STRINGS.waitingForCells}
        </div>
      ) : (
        <div className="space-y-2">
          {mergedRows.map((row) =>
            row.kind === 'cell' ? (
              <ModelResultRow
                key={row.cell.id}
                cell={row.cell}
                expectedJson={expectedJson}
                evalType={evalType}
                onRerun={() =>
                  rerunCellMutation.mutate({ runId, cellId: row.cell.id })
                }
              />
            ) : (
              <PlaceholderModelRow
                key={`pseudo-${row.provider}-${row.modelId}`}
                runId={runId}
                provider={row.provider}
                modelId={row.modelId}
                isLatest={isLatest}
              />
            ),
          )}
        </div>
      )}
    </div>
  );
}

// ─── helpers ────────────────────────────────────────────────────────────────────

interface ConfiguredModel {
  provider: EvalProviderENUM;
  modelId: string;
}

type MergedRow =
  | { kind: 'cell'; cell: RunCellDTO }
  | { kind: 'placeholder'; provider: EvalProviderENUM; modelId: string };

/**
 * Build the union of (a) every model currently configured on the test case
 * and (b) every cell produced by the displayed run. Order:
 *   1. configured models in their declared order (placeholder if no cell yet)
 *   2. cells from the run whose model isn't in the current config (orphans
 *      from a model that was removed after the run kicked off)
 *
 * Exported for unit testing.
 */
export function buildMergedRows(
  configuredModels: readonly ConfiguredModel[] | null,
  cells: readonly RunCellDTO[],
): MergedRow[] {
  const cellByKey = new Map<string, RunCellDTO>();
  for (const c of cells) {
    cellByKey.set(`${c.provider}::${c.modelId}`, c);
  }
  const consumed = new Set<string>();
  const rows: MergedRow[] = [];

  if (configuredModels) {
    for (const m of configuredModels) {
      const key = `${m.provider}::${m.modelId}`;
      const cell = cellByKey.get(key);
      if (cell) {
        rows.push({ kind: 'cell', cell });
        consumed.add(key);
      } else {
        rows.push({ kind: 'placeholder', provider: m.provider, modelId: m.modelId });
      }
    }
  }

  // Orphan cells: in the run but no longer configured on the test case.
  for (const c of cells) {
    const key = `${c.provider}::${c.modelId}`;
    if (consumed.has(key)) continue;
    rows.push({ kind: 'cell', cell: c });
  }

  return rows;
}

// ─── PlaceholderModelRow ───────────────────────────────────────────────────────

interface PlaceholderModelRowProps {
  runId: string;
  provider: EvalProviderENUM;
  modelId: string;
  isLatest: boolean;
}

function PlaceholderModelRow({ runId, provider, modelId, isLatest }: PlaceholderModelRowProps) {
  // Per-row mutation: spawning one useAddCellAndRun per placeholder gives
  // each row its own isPending + error state. Without this, clicking Run on
  // row A would disable row B's button and surface A's error on B (the prior
  // shared-mutation behaviour).
  const addCellMutation = useAddCellAndRun();
  const providerLabel = STRINGS.providerLabels[provider] ?? provider;
  const onRun = isLatest
    ? () => addCellMutation.mutate({ runId, provider, modelId })
    : undefined;
  const isRunning = addCellMutation.isPending;
  const errorText = addCellMutation.isError
    ? errorToMessage(addCellMutation.error)
    : null;

  return (
    <div
      className="rounded-md border border-dashed border-gray-200 px-4 py-3 bg-gray-50"
      aria-label={`${providerLabel}/${modelId} ${STRINGS.notYetTested}`}
    >
      <div className="flex items-center gap-3">
        <span className="flex-1 min-w-0">
          <span className="text-xs text-gray-400 mr-1">{providerLabel}</span>
          <span className="text-sm font-medium text-gray-600 truncate">{modelId}</span>
        </span>
        <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-500">
          {STRINGS.notYetTested}
        </span>
        {onRun && (
          <button
            type="button"
            onClick={onRun}
            disabled={isRunning}
            aria-label={`${STRINGS.runRow} ${providerLabel}/${modelId}`}
            className="ml-1 rounded px-2 py-0.5 text-xs border border-gray-300 text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-blue-500"
          >
            {STRINGS.runRow}
          </button>
        )}
      </div>
      {!onRun && (
        <p className="mt-1 text-xs text-gray-400">{STRINGS.notYetTestedHistoricalHint}</p>
      )}
      {errorText && (
        <p className="mt-2 text-xs text-red-600" role="alert">
          {errorText}
        </p>
      )}
    </div>
  );
}

// Map an axios mutation error to a localized, user-actionable message.
// The two common conflict/validation cases get friendly copy. For other 4xx
// client errors we surface the server-supplied message (e.g. RUN_NOT_FOUND,
// validation detail) so it isn't collapsed to the generic "Try again." 5xx /
// network / unknown errors stay generic — a raw server stack message is not
// useful to the operator. (parseEvalSvcError uses axios.isAxiosError for
// cross-realm safety since axios is a peerDep.)
function errorToMessage(error: unknown): string {
  const parsed = parseEvalSvcError(error);
  if (parsed.status === 400) return STRINGS.errorModelNotInConfig;
  if (parsed.status === 409) return STRINGS.errorDuplicateCell;
  if (parsed.status !== null && parsed.status >= 400 && parsed.status < 500) {
    return parsed.message || STRINGS.errorGeneric;
  }
  return STRINGS.errorGeneric;
}
