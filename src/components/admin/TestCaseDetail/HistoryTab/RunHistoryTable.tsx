import React from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useRunHistory } from '../../../../hooks/useRunHistory';
import type { RunDTO } from '@redbricksoftware/eval-svc-sdk/types';
import { EvalRunKindENUM, EvalRunStatusENUM } from '@redbricksoftware/eval-svc-sdk/types';
import { formatDistanceToNow, type Locale } from 'date-fns';
import { useEvalSvc } from '../../../../provider/evalSvcContext';
import { formatCostUsd } from '../../../../format';
import { EVAL_SVC_I18N_NS } from '../../../../i18n';

// Tailwind classes for run-status pills — visual styling, not translatable copy.
const STATUS_COLORS: Record<string, string> = {
  [EvalRunStatusENUM.PENDING]: 'bg-gray-100 text-gray-600',
  [EvalRunStatusENUM.RUNNING]: 'bg-blue-100 text-blue-700',
  [EvalRunStatusENUM.COMPLETED]: 'bg-green-100 text-green-700',
  [EvalRunStatusENUM.FAILED]: 'bg-red-100 text-red-700',
};

const TRIGGER_KIND_LABEL_KEYS: Partial<Record<EvalRunKindENUM, string>> = {
  [EvalRunKindENUM.SCHEDULED]: 'history.kindLabels.SCHEDULED',
  [EvalRunKindENUM.WEBHOOK]: 'history.kindLabels.WEBHOOK',
};

function formatRelativeTime(
  dateStr: string | null,
  opts?: { dateFnsLocale?: Locale; intlLocale?: string },
): { relative: string; absolute: string } {
  if (!dateStr) return { relative: '—', absolute: '—' };
  const date = new Date(dateStr);
  // `new Date('garbage')` yields an Invalid Date rather than throwing.
  // formatDistanceToNow throws a RangeError on it (caught below), but
  // toLocaleString would silently render the literal 'Invalid Date' — guard
  // up-front and return the em-dash placeholder, matching formatAbsoluteDate
  // in src/format.ts (finding 01-F2).
  if (Number.isNaN(date.getTime())) return { relative: '—', absolute: '—' };
  try {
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

interface RunRowProps {
  run: RunDTO;
  onClick: () => void;
  dateFnsLocale?: Locale;
  intlLocale?: string;
  t: TFunction;
}

function RunRow({ run, onClick, dateFnsLocale, intlLocale, t }: RunRowProps) {
  const { relative, absolute } = formatRelativeTime(run.startedAt, {
    dateFnsLocale,
    intlLocale,
  });
  const statusLabel = t(`history.statusLabels.${run.status}`, { defaultValue: run.status });
  const statusColor = STATUS_COLORS[run.status] ?? 'bg-gray-100 text-gray-500';
  const triggerKindKey = TRIGGER_KIND_LABEL_KEYS[run.kind];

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
      aria-label={t('history.rowAria', { absolute })}
    >
      <td className="px-4 py-3 text-sm text-gray-700" title={absolute}>
        <time dateTime={run.startedAt ?? ''} title={absolute}>
          {relative}
        </time>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-1.5">
          <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${statusColor}`}
          >
            {statusLabel}
          </span>
          {triggerKindKey && (
            <span className="inline-flex items-center rounded-full bg-purple-50 px-2 py-0.5 text-xs font-medium text-purple-700 ring-1 ring-inset ring-purple-200">
              {t(triggerKindKey)}
            </span>
          )}
        </div>
      </td>
      <td className="px-4 py-3 text-sm tabular-nums">
        <span className="text-green-700 font-medium">{run.passedCells}</span>
        <span className="text-gray-400">/{run.totalCells}</span>
      </td>
      <td className="px-4 py-3 text-sm tabular-nums text-yellow-600">
        {run.erroredCells > 0 ? run.erroredCells : <span className="text-gray-300">—</span>}
      </td>
      <td className="px-4 py-3 text-sm tabular-nums text-gray-700">
        {formatCostUsd(run.totalCostUsd, intlLocale)}
      </td>
      <td className="px-4 py-3 text-sm text-gray-500">
        {run.triggeredByUserId ? (
          <abbr title={run.triggeredByUserId}>
            {run.triggeredByUserId.slice(0, 8)}&hellip;
          </abbr>
        ) : (
          t('runHeader.triggeredBySystem')
        )}
      </td>
    </tr>
  );
}

export interface RunHistoryTableProps {
  testCaseId: string;
  onSelectRun: (runId: string) => void;
}

export function RunHistoryTable({ testCaseId, onSelectRun }: RunHistoryTableProps) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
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
        {t('history.loading')}
      </div>
    );
  }

  if (!runs.length) {
    return (
      <div data-testid="history-tab" className="flex items-center justify-center py-8 text-gray-400 text-sm">
        {t('history.empty')}
      </div>
    );
  }

  return (
    <div data-testid="history-tab" className="space-y-3">
      <div className="overflow-x-auto rounded-md border border-gray-200">
        <table className="min-w-full divide-y divide-gray-200" aria-label={t('history.tableAria')}>
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('history.columns.startedAt')}
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('history.columns.status')}
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('history.columns.passedOf')}
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('history.columns.erroredCells')}
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('history.columns.totalCost')}
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('history.columns.triggeredBy')}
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
                t={t}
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
            {isFetchingNextPage ? t('history.loading') : t('history.loadMore')}
          </button>
        </div>
      )}
    </div>
  );
}
