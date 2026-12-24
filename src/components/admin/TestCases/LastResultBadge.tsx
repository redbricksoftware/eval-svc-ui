import { useTranslation } from 'react-i18next';
import type { RunDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/run.dto';
import { EvalRunStatusENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-run-status.enum';
import { EVAL_SVC_I18N_NS } from '../../../i18n';

export interface LastResultBadgeProps {
  // Presentational only — the run is resolved once per page by the parent table
  // via useLatestRunsForTestCases (one batch request), NOT one query per badge.
  // This is the N+1 fix: badges no longer each mount their own query.
  run: RunDTO | null | undefined;
  isLoading: boolean;
}

export function LastResultBadge({ run, isLoading }: LastResultBadgeProps) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);

  if (isLoading) {
    return (
      <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-400">
        {t('lastResult.loading')}
      </span>
    );
  }

  if (!run) {
    return (
      <span
        aria-label={t('lastResult.noRunsAria')}
        className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-400"
      >
        {t('lastResult.noRuns')}
      </span>
    );
  }

  if (run.status === EvalRunStatusENUM.RUNNING || run.status === EvalRunStatusENUM.PENDING) {
    return (
      <span
        aria-label={t('lastResult.runStatusAria', { status: run.status.toLowerCase() })}
        className="inline-flex items-center rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-medium text-yellow-800"
      >
        {run.status === EvalRunStatusENUM.RUNNING
          ? t('lastResult.running')
          : t('lastResult.pending')}
      </span>
    );
  }

  if (run.status === EvalRunStatusENUM.FAILED) {
    return (
      <span
        aria-label={t('lastResult.runFailedAria')}
        className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700"
      >
        {t('lastResult.failed')}
      </span>
    );
  }

  // COMPLETED
  const allPassed = run.failedCells === 0 && run.erroredCells === 0;
  const colorClass = allPassed
    ? 'bg-green-100 text-green-800'
    : 'bg-red-100 text-red-700';

  return (
    <span
      aria-label={t('lastResult.passedAria', {
        passed: run.passedCells,
        total: run.totalCells,
      })}
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${colorClass}`}
    >
      {run.passedCells}/{run.totalCells}
    </span>
  );
}
