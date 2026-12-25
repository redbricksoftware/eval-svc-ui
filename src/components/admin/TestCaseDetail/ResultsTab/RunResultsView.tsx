import React from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useRun } from '../../../../hooks/useRun';
import { useRunCells } from '../../../../hooks/useRunCells';
import { useRunEventsSse } from '../../../../hooks/useRunEventsSse';
import { useRerunCell } from '../../../../hooks/useRerunCell';
import { useOneAtATime } from '../../../../hooks/useOneAtATime';
import { useRerunRun } from '../../../../hooks/useRerunRun';
import { useTestCase } from '../../../../hooks/useTestCase';
import { useAddCellAndRun } from '../../../../hooks/useAddCellAndRun';
import { useLatestRunForTestCase } from '../../../../hooks/useLatestRunForTestCase';
import { useEvalSettings } from '../../../../hooks/useEvalSettings';
import { parseEvalSvcError } from '../../../../errors/parseEvalSvcError';
import { ModelResultRow } from './ModelResultRow';
import { EvalRunStatusENUM } from '@redbricksoftware/eval-svc-sdk/types';
import { EvalRunCellStatusENUM } from '@redbricksoftware/eval-svc-sdk/types';
import type { EvalProviderENUM } from '@redbricksoftware/eval-svc-sdk/types';
import type { EvalTypeENUM } from '@redbricksoftware/eval-svc-sdk/types';
import type { RunCellDTO } from '@redbricksoftware/eval-svc-sdk/types';
import {
  parseTestCaseSnapshot,
  buildMergedRows,
} from './runResultsView.helpers';
import { formatCostUsd, formatAbsoluteDate } from '../../../../format';
import { useEvalSvc } from '../../../../provider/evalSvcContext';
import { EVAL_SVC_I18N_NS } from '../../../../i18n';

// Tailwind classes for run-status pills — visual styling, not translatable copy,
// so these stay code-side rather than in the i18n bundle.
// ABORTED is a real terminal state (see EvalRunStatusENUM), so it gets its own
// label + color rather than falling into the unknown-status gray fallback —
// same policy as ModelResultRow's StatusPill: never leak a raw enum key for a
// value the UI does know about. The fallback below still covers genuine drift
// (a status shipped server-side before this bundle catches up).
const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-gray-100 text-gray-600',
  RUNNING: 'bg-blue-100 text-blue-700',
  COMPLETED: 'bg-green-100 text-green-700',
  ABORTED: 'bg-orange-100 text-orange-700',
  FAILED: 'bg-red-100 text-red-700',
};

// Whether the displayed run is the test case's newest one. Tri-state on
// purpose: while useLatestRunForTestCase is in flight (or if it failed) we do
// NOT know, and both affordances assert something — the per-row Run button
// says "this run is still mutable", the historical hint says "it isn't". A
// boolean forced one of those claims onto the loading window.
type LatestRunState = 'unknown' | 'latest' | 'historical';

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

// Inline failure surface for a failed READ. Mirrors ModelsPicker's catalog
// error: role="alert" copy plus a retry that re-runs the query, so a 403/5xx/
// network blip is recoverable without a page reload.
function QueryErrorCard({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  return (
    <div
      role="alert"
      className="flex items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-3"
    >
      <span className="text-sm text-red-600">{message}</span>
      <button
        type="button"
        onClick={onRetry}
        className="flex-shrink-0 cursor-pointer rounded border border-red-300 px-2 py-0.5 text-xs text-red-600 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-500"
      >
        {t('results.retry')}
      </button>
    </div>
  );
}

export interface RunResultsViewProps {
  runId: string;
  testCaseId: string;
  onRerunAll?: (newRunId: string) => void;
}

export function RunResultsView({ runId, testCaseId, onRerunAll }: RunResultsViewProps) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  const { config } = useEvalSvc();
  // The configured judge model produced every verdict on this run; surface it on
  // each JudgeVerdictView caption instead of the generic "default judge" fallback.
  const { data: settings } = useEvalSettings();
  const {
    data: run,
    isLoading: runLoading,
    isError: runFailed,
    refetch: refetchRun,
  } = useRun(runId);
  const {
    data: cellsResp,
    isLoading: cellsLoading,
    isError: cellsFailed,
    refetch: refetchCells,
  } = useRunCells(runId);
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

  const rerunRunMutation = useRerunRun();
  const oneAtATime = useOneAtATime();

  const { data: latestRun, isSuccess: latestRunResolved } =
    useLatestRunForTestCase(testCaseId);
  // isSuccess (not `data !== undefined`): a resolved "no runs yet" answer is
  // `null`, which is a real verdict, while an in-flight OR failed query leaves
  // data undefined and the question genuinely unanswered.
  const latestState: LatestRunState = !latestRunResolved
    ? 'unknown'
    : latestRun?.id === runId
      ? 'latest'
      : 'historical';

  // Memoized so the `?? []` fallback doesn't hand a fresh array identity to the
  // buildMergedRows useMemo on every render (EVALUI-PERF-003).
  const cells = React.useMemo(() => cellsResp?.items ?? [], [cellsResp?.items]);

  // isFreshRun: run exists, no cells completed yet, and all cells are still
  // PENDING. The cells.length > 0 guard prevents the loading state (empty
  // array before cells query resolves) from triggering the "fresh" label.
  const isFreshRun =
    run !== undefined &&
    run.completedCells === 0 &&
    cells.length > 0 &&
    cells.every((c) => c.status === EvalRunCellStatusENUM.PENDING);

  // Zod-validate the frozen snapshot at this boundary (it's `unknown` in the
  // DTO) rather than trusting an `as` cast. Memoized so a live run's per-SSE-tick
  // re-render doesn't re-safeParse an unchanging snapshot (EVALUI-PERF-003).
  const { expectedJson, evalType } = React.useMemo(
    () => parseTestCaseSnapshot(run?.testCaseSnapshot),
    [run?.testCaseSnapshot],
  );

  // Build the row list: every currently-configured model in testCase.models
  // plus any cells the run produced that aren't in the current config (e.g.
  // a model was removed from the test case after the run kicked off). Each
  // row is either a real RunCellDTO or a synthesized placeholder discriminated
  // by `kind: 'placeholder'`. Memoized so the merge only re-runs when the
  // models or cells actually change, not on every render (EVALUI-PERF-003).
  const mergedRows = React.useMemo(
    () => buildMergedRows(testCase?.models ?? null, cells),
    [testCase?.models, cells],
  );

  // Use mutate (not mutateAsync) with onSuccess/onError so a rejected run-start
  // can never become a floating promise: a 5xx/409/503 surfaces an inline error
  // instead of being silently swallowed (the operator was left clicking with no
  // feedback). Mirrors the parseEvalSvcError pattern used in TestCaseEditor.
  const [rerunError, setRerunError] = React.useState<string | null>(null);
  const handleRerunAll = () => {
    oneAtATime((done) => {
      setRerunError(null);
      rerunRunMutation.mutate(
        { testCaseId },
        {
          onSuccess: (result) => onRerunAll?.(result.runId),
          onError: (err) => setRerunError(errorToMessage(err, t, 'rerunAll')),
          onSettled: done,
        },
      );
    });
  };

  if (runLoading) return <div data-testid="results-tab"><RunHeaderSkeleton /></div>;

  // A FAILED first run fetch is terminal: without this the view fell back to the
  // "Loading results…" copy below and sat there forever, with no error and no
  // way to retry.
  if (runFailed && !run) {
    return (
      <div data-testid="results-tab">
        <QueryErrorCard
          message={t('results.errorLoadingRun')}
          onRetry={() => void refetchRun()}
        />
      </div>
    );
  }

  // Not loading, not failed, still no run: the query is disabled (empty runId).
  if (!run) {
    return (
      <div data-testid="results-tab" className="flex items-center justify-center py-12 text-gray-400 text-sm">
        {t('results.loading')}
      </div>
    );
  }

  const statusLabel = t(`results.runStatus.${run.status}`, { defaultValue: run.status });
  const statusColor = STATUS_COLORS[run.status] ?? 'bg-gray-100 text-gray-600';
  const isRunning = run.status === EvalRunStatusENUM.RUNNING || run.status === EvalRunStatusENUM.PENDING;

  return (
    <div data-testid="results-tab" className="space-y-4">
      {/* A later fetch failed: what is loaded stays. */}
      {(runFailed || (cellsFailed && cellsResp)) && (
        <QueryErrorCard
          message={t('results.errorRefreshing')}
          onRetry={() => {
            void refetchRun();
            void refetchCells();
          }}
        />
      )}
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
                <strong>{run.passedCells}</strong>/{run.totalCells} {t('results.passedOf')}
              </span>
              {run.failedCells > 0 && (
                <span className="text-xs text-red-600">{t('results.failedCount', { n: run.failedCells })}</span>
              )}
              {run.erroredCells > 0 && (
                <span className="text-xs text-yellow-600">{t('results.erroredCount', { n: run.erroredCells })}</span>
              )}
            </div>

            {/* Metadata */}
            <div className="flex items-center gap-4 text-xs text-gray-400">
              <span>
                {t('results.totalCost')}{' '}
                <strong className="text-gray-600">{formatCostUsd(run.totalCostUsd, config.intlLocale)}</strong>
              </span>
              <span>
                {t('results.startedAt')} {formatAbsoluteDate(run.startedAt, config.intlLocale)}
              </span>
              <span>
                {t('results.triggeredBy')}{' '}
                {run.triggeredByUserId ? (
                  <abbr title={run.triggeredByUserId}>
                    {run.triggeredByUserId.slice(0, 8)}&hellip;
                  </abbr>
                ) : (
                  t('runHeader.triggeredBySystem')
                )}
              </span>
            </div>
          </div>

          {/* Re-run all / Run all button */}
          <div className="flex flex-shrink-0 flex-col items-end gap-1">
            <button
              type="button"
              onClick={handleRerunAll}
              disabled={rerunRunMutation.isPending || isRunning}
              aria-label={isFreshRun ? t('results.runAll') : t('results.rerunAll')}
              className="cursor-pointer rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-blue-500"
            >
              {isFreshRun ? t('results.runAll') : t('results.rerunAll')}
            </button>
            {rerunError && (
              <p className="max-w-xs text-right text-xs text-red-600" role="alert">
                {rerunError}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Cell rows */}
      {cellsLoading ? (
        <div className="space-y-2">
          <CellSkeleton />
          <CellSkeleton />
        </div>
      ) : cellsFailed && !cellsResp ? (
        // Deliberately NOT the merged row list: on a failed cells fetch `cells`
        // is empty, so every configured model would render as a "Not yet
        // tested" placeholder — telling the operator an already-tested model
        // was never run.
        <QueryErrorCard
          message={t('results.errorLoadingCells')}
          onRetry={() => void refetchCells()}
        />
      ) : mergedRows.length === 0 ? (
        <div className="flex items-center justify-center py-8 text-gray-400 text-sm">
          {t('results.waitingForCells')}
        </div>
      ) : (
        // Real list semantics: each row is a listitem, so a screen reader
        // announces position ("2 of 3") and a placeholder row's accessible
        // name is actually computed (an aria-label on a role-less div is not).
        // The explicit role="list" survives the `list-style:none` that Tailwind
        // preflight applies, which drops list semantics in Safari/VoiceOver.
        <ul role="list" aria-label={t('results.modelListAria')} className="space-y-2">
          {mergedRows.map((row) =>
            row.kind === 'cell' ? (
              <CellResultRow
                key={row.cell.id}
                runId={runId}
                cell={row.cell}
                expectedJson={expectedJson}
                evalType={evalType}
                judgeModel={
                  (run.testCaseSnapshot as { judge?: { modelId?: string } } | null)
                    ?.judge?.modelId ?? settings?.judgeModelId
                }
              />
            ) : (
              <PlaceholderModelRow
                key={`pseudo-${row.provider}-${row.modelId}`}
                runId={runId}
                provider={row.provider}
                modelId={row.modelId}
                latestState={latestState}
              />
            ),
          )}
        </ul>
      )}
    </div>
  );
}

// ─── CellResultRow ─────────────────────────────────────────────────────────────

interface CellResultRowProps {
  runId: string;
  cell: RunCellDTO;
  expectedJson: unknown;
  evalType: EvalTypeENUM;
  judgeModel?: string;
}

// Owns ONE useRerunCell per row, for the same reason PlaceholderModelRow owns
// one useAddCellAndRun per row: a single mutation hoisted into RunResultsView
// put row A's isPending on row B's button and row A's error under row B. It
// also gives the rerun POST an error surface at all — previously `mutate` was
// called bare, so a 409/5xx/network failure was completely silent and the
// operator was left clicking a button that appeared to do nothing.
function CellResultRow({ runId, cell, expectedJson, evalType, judgeModel }: CellResultRowProps) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  const rerunMutation = useRerunCell();
  const oneAtATime = useOneAtATime();

  return (
    <li>
      <ModelResultRow
        cell={cell}
        expectedJson={expectedJson}
        evalType={evalType}
        judgeModel={judgeModel}
        onRerun={() => oneAtATime((done) => rerunMutation.mutate({ runId, cellId: cell.id }, { onSettled: done }))}
        rerunPending={rerunMutation.isPending}
        rerunError={
          rerunMutation.isError
            ? errorToMessage(rerunMutation.error, t, 'rerunCell')
            : null
        }
      />
    </li>
  );
}

// ─── PlaceholderModelRow ───────────────────────────────────────────────────────

interface PlaceholderModelRowProps {
  runId: string;
  provider: EvalProviderENUM;
  modelId: string;
  latestState: LatestRunState;
}

function PlaceholderModelRow({ runId, provider, modelId, latestState }: PlaceholderModelRowProps) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  // Per-row mutation: spawning one useAddCellAndRun per placeholder gives
  // each row its own isPending + error state. Without this, clicking Run on
  // row A would disable row B's button and surface A's error on B (the prior
  // shared-mutation behaviour).
  const addCellMutation = useAddCellAndRun();
  const oneAtATime = useOneAtATime();
  const providerLabel = t(`results.providerLabels.${provider}`, { defaultValue: provider });
  const onRun =
    latestState === 'latest'
      ? () => oneAtATime((done) => addCellMutation.mutate({ runId, provider, modelId }, { onSettled: done }))
      : undefined;
  const isRunning = addCellMutation.isPending;
  const errorText = addCellMutation.isError
    ? errorToMessage(addCellMutation.error, t, 'addCell')
    : null;

  return (
    <li
      className="rounded-md border border-dashed border-gray-200 px-4 py-3 bg-gray-50"
      aria-label={`${providerLabel}/${modelId} ${t('results.notYetTested')}`}
    >
      <div className="flex items-center gap-3">
        <span className="flex-1 min-w-0">
          <span className="text-xs text-gray-400 mr-1">{providerLabel}</span>
          <span className="text-sm font-medium text-gray-600 truncate">{modelId}</span>
        </span>
        <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-500">
          {t('results.notYetTested')}
        </span>
        {onRun && (
          <button
            type="button"
            onClick={onRun}
            disabled={isRunning}
            aria-label={`${t('results.runRow')} ${providerLabel}/${modelId}`}
            className="ml-1 rounded px-2 py-0.5 text-xs border border-gray-300 text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-blue-500"
          >
            {t('results.runRow')}
          </button>
        )}
      </div>
      {/* Only on a RESOLVED historical run — 'unknown' renders neither this nor
          the Run button, so the latest run no longer flashes the hint while the
          latest-run query is still in flight. */}
      {latestState === 'historical' && (
        <p className="mt-1 text-xs text-gray-400">{t('results.notYetTestedHistoricalHint')}</p>
      )}
      {errorText && (
        <p className="mt-2 text-xs text-red-600" role="alert">
          {errorText}
        </p>
      )}
    </li>
  );
}

// Map an axios mutation error to a localized, user-actionable message.
// The same status means different things per path, so `context` selects the
// mapping rather than one table guessing:
//   addCell   — 400 "model isn't in the config yet", 409 "already has a cell"
//   rerunCell — 409 "cell is not in a terminal status" (eval-svc's only
//               conflict on this route); it is NOT a duplicate-cell conflict,
//               so the add-cell copy must not leak here
//   rerunAll  — 400/409 are validation/conflict on the whole-run start, which
//               neither of the above describes, so fall through to the server
//               message
// For other 4xx client errors we surface the server-supplied message (e.g.
// RUN_NOT_FOUND, validation detail) so it isn't collapsed to the generic "Try
// again." 5xx / network / unknown errors stay generic — a raw server stack
// message is not useful to the operator. (parseEvalSvcError uses
// axios.isAxiosError for cross-realm safety since axios is a peerDep.)
function errorToMessage(
  error: unknown,
  t: TFunction,
  context: 'addCell' | 'rerunCell' | 'rerunAll',
): string {
  const parsed = parseEvalSvcError(error);
  if (context === 'addCell') {
    if (parsed.status === 400) return t('results.errorModelNotInConfig');
    if (parsed.status === 409) return t('results.errorDuplicateCell');
  }
  if (context === 'rerunCell' && parsed.status === 409) {
    return t('results.errorCellNotTerminal');
  }
  if (parsed.status !== null && parsed.status >= 400 && parsed.status < 500) {
    return parsed.message || t('results.errorGeneric');
  }
  return t('results.errorGeneric');
}
