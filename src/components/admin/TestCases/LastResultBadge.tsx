import React from 'react';
import { useLatestRunForTestCase } from '../../../hooks/useLatestRunForTestCase';
import { EvalRunStatusENUM } from '@kineticflux/shared-dto/dist/shared/enums/eval-run-status.enum';

const STRINGS = {
  loading: '…',
  noRuns: '—',
  running: 'running…',
  pending: 'pending…',
  failed: 'FAILED',
};

export interface LastResultBadgeProps {
  testCaseId: string;
}

export function LastResultBadge({ testCaseId }: LastResultBadgeProps) {
  const { data: run, isLoading } = useLatestRunForTestCase(testCaseId);

  if (isLoading) {
    return (
      <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-400">
        {STRINGS.loading}
      </span>
    );
  }

  if (!run) {
    return (
      <span
        aria-label="no runs"
        className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-400"
      >
        {STRINGS.noRuns}
      </span>
    );
  }

  if (run.status === EvalRunStatusENUM.RUNNING || run.status === EvalRunStatusENUM.PENDING) {
    return (
      <span
        aria-label={`run ${run.status.toLowerCase()}`}
        className="inline-flex items-center rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-medium text-yellow-800"
      >
        {run.status === EvalRunStatusENUM.RUNNING ? STRINGS.running : STRINGS.pending}
      </span>
    );
  }

  if (run.status === EvalRunStatusENUM.FAILED) {
    return (
      <span
        aria-label="run failed"
        className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700"
      >
        {STRINGS.failed}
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
      aria-label={`${run.passedCells} of ${run.totalCells} passed`}
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${colorClass}`}
    >
      {run.passedCells}/{run.totalCells}
    </span>
  );
}
