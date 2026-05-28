import React from 'react';
import { useRunHistory } from '../../../../hooks/useRunHistory';
import type { RunDTO } from '@kineticflux/shared-dto/eval/run.dto';
import { EvalRunStatusENUM } from '@kineticflux/shared-dto/enums/eval-run-status.enum';
import { formatDistanceToNow, type Locale } from 'date-fns';
import { useEvalSvc } from '../../../../provider/EvalSvcProvider';

const STRINGS = {
  columns: {
    startedAt: 'Started',
    status: 'Status',
    passedOf: 'Passed',
    erroredCells: 'Errors',
    totalCost: 'Cost',
    triggeredBy: 'Triggered by',
  },
  empty: 'No runs yet.',
  loadMore: 'Load more',
  loading: 'Loading…',
  statusLabels: {
    [EvalRunStatusENUM.PENDING]: 'Pending',
    [EvalRunStatusENUM.RUNNING]: 'Running',
    [EvalRunStatusENUM.COMPLETED]: 'Completed',
    [EvalRunStatusENUM.FAILED]: 'Failed',
  } as Record<string, string>,
  statusColors: {
    [EvalRunStatusENUM.PENDING]: 'bg-gray-100 text-gray-600',
    [EvalRunStatusENUM.RUNNING]: 'bg-blue-100 text-blue-700',
    [EvalRunStatusENUM.COMPLETED]: 'bg-green-100 text-green-700',
    [EvalRunStatusENUM.FAILED]: 'bg-red-100 text-red-700',
  } as Record<string, string>,
};

function formatRelativeTime(
  dateStr: string | null,
  opts?: { dateFnsLocale?: Locale; intlLocale?: string },
): { relative: string; absolute: string } {
  if (!dateStr) return { relative: '—', absolute: '—' };
  try {
    const date = new Date(dateStr);
    return {
      relative: formatDistanceToNow(date, {
        addSuffix: true,
        locale: opts?.dateFnsLocale,
      }),
      absolute: date.toLocaleString(opts?.intlLocale),
    };
  } catch {
    return { relative: dateStr, absolute: dateStr };
  }
}

function formatCost(cost: number): string {
  return `$${cost.toFixed(4)}`;
}

interface RunRowProps {
  run: RunDTO;
  onClick: () => void;
  dateFnsLocale?: Locale;
  intlLocale?: string;
}

function RunRow({ run, onClick, dateFnsLocale, intlLocale }: RunRowProps) {
  const { relative, absolute } = formatRelativeTime(run.startedAt, {
    dateFnsLocale,
    intlLocale,
  });
  const statusLabel = STRINGS.statusLabels[run.status] ?? run.status;
  const statusColor = STRINGS.statusColors[run.status] ?? 'bg-gray-100 text-gray-500';

  function handleKeyDown(e: React.KeyboardEvent<HTMLTableRowElement>) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  }

  return (
    <tr
      className="cursor-pointer hover:bg-blue-50 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 focus-visible:outline-offset-[-2px]"
      onClick={onClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      aria-label={`Run started ${absolute}`}
    >
      <td className="px-4 py-3 text-sm text-gray-700" title={absolute}>
        <time dateTime={run.startedAt ?? ''} title={absolute}>
          {relative}
        </time>
      </td>
      <td className="px-4 py-3">
        <span
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${statusColor}`}
        >
          {statusLabel}
        </span>
      </td>
      <td className="px-4 py-3 text-sm tabular-nums">
        <span className="text-green-700 font-medium">{run.passedCells}</span>
        <span className="text-gray-400">/{run.totalCells}</span>
      </td>
      <td className="px-4 py-3 text-sm tabular-nums text-yellow-600">
        {run.erroredCells > 0 ? run.erroredCells : <span className="text-gray-300">—</span>}
      </td>
      <td className="px-4 py-3 text-sm tabular-nums text-gray-700">
        {formatCost(run.totalCostUsd)}
      </td>
      <td className="px-4 py-3 text-sm text-gray-500">
        {run.triggeredByUserId ?? '—'}
      </td>
    </tr>
  );
}

export interface RunHistoryTableProps {
  testCaseId: string;
  onSelectRun: (runId: string) => void;
}

export function RunHistoryTable({ testCaseId, onSelectRun }: RunHistoryTableProps) {
  const { config } = useEvalSvc();
  const {
    data,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useRunHistory(testCaseId);

  const runs: RunDTO[] = data?.pages.flatMap((p) => p.items) ?? [];

  if (isLoading) {
    return (
      <div data-testid="history-tab" className="flex items-center justify-center py-8 text-gray-400 text-sm">
        {STRINGS.loading}
      </div>
    );
  }

  if (!runs.length) {
    return (
      <div data-testid="history-tab" className="flex items-center justify-center py-8 text-gray-400 text-sm">
        {STRINGS.empty}
      </div>
    );
  }

  return (
    <div data-testid="history-tab" className="space-y-3">
      <div className="overflow-x-auto rounded-md border border-gray-200">
        <table className="min-w-full divide-y divide-gray-200" aria-label="Run history">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {STRINGS.columns.startedAt}
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {STRINGS.columns.status}
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {STRINGS.columns.passedOf}
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {STRINGS.columns.erroredCells}
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {STRINGS.columns.totalCost}
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {STRINGS.columns.triggeredBy}
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-100">
            {runs.map((run) => (
              <RunRow
                key={run.id}
                run={run}
                onClick={() => onSelectRun(run.id)}
                dateFnsLocale={config.dateFnsLocale}
                intlLocale={config.intlLocale}
              />
            ))}
          </tbody>
        </table>
      </div>

      {hasNextPage && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => fetchNextPage()}
            disabled={!hasNextPage || isFetchingNextPage}
            className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-blue-500"
          >
            {isFetchingNextPage ? STRINGS.loading : STRINGS.loadMore}
          </button>
        </div>
      )}
    </div>
  );
}
