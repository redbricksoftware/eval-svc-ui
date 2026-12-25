import { useTranslation } from 'react-i18next';
import type { TestCaseDTO } from '@redbricksoftware/eval-svc-sdk/types';
import { useLatestRunsForTestCases } from '../../../hooks/useLatestRunsForTestCases';
import { EVAL_SVC_I18N_NS } from '../../../i18n';
import { ModelsChips } from './ModelsChips';
import { LastResultBadge } from './LastResultBadge';

export interface TestCasesTableProps {
  items: TestCaseDTO[];
  onRowClick: (id: string) => void;
  onRunClick: (id: string) => void;
  /** The test case whose run is being started: no other can be started meanwhile. */
  startingRunOf?: string;
}

export function TestCasesTable({ items, onRowClick, onRunClick, startingRunOf }: TestCasesTableProps) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  // One batch request resolves the latest run for every row on this page,
  // replacing the prior per-row N+1 (one GET per LastResultBadge).
  const { byTestCaseId, isLoading: lastRunsLoading } = useLatestRunsForTestCases(
    items.map((item) => item.id),
  );

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200">
      <table className="min-w-full divide-y divide-gray-200 text-sm">
        <thead className="bg-gray-50">
          <tr>
            <th scope="col" className="px-4 py-3 text-left font-medium text-gray-600">
              {t('table.columns.name')}
            </th>
            <th scope="col" className="px-4 py-3 text-left font-medium text-gray-600">
              {t('table.columns.evalType')}
            </th>
            <th scope="col" className="px-4 py-3 text-left font-medium text-gray-600">
              {t('table.columns.models')}
            </th>
            <th scope="col" className="px-4 py-3 text-left font-medium text-gray-600">
              {t('table.columns.tags')}
            </th>
            <th scope="col" className="px-4 py-3 text-left font-medium text-gray-600">
              {t('table.columns.lastResult')}
            </th>
            <th scope="col" className="px-4 py-3 text-left font-medium text-gray-600">
              {t('table.columns.enabled')}
            </th>
            <th scope="col" className="px-4 py-3 text-left font-medium text-gray-600">
              {t('table.columns.actions')}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 bg-white">
          {items.map((item) => (
            <tr
              key={item.id}
              className="hover:bg-gray-50 transition-colors"
            >
              <td className="px-4 py-3">
                <div className="flex flex-col items-start gap-1">
                  <button
                    type="button"
                    onClick={() => onRowClick(item.id)}
                    className="font-medium text-blue-600 hover:underline text-left"
                  >
                    {item.name}
                  </button>
                  {(item.scheduleEnabled || item.webhookEnabled || (item.attachments?.length ?? 0) > 0) && (
                    <div className="flex flex-wrap gap-1">
                      {(item.attachments?.length ?? 0) > 0 && (
                        <span className="inline-flex items-center rounded-full bg-sky-50 px-1.5 py-0.5 text-[11px] font-medium text-sky-700 ring-1 ring-inset ring-sky-200">
                          {item.attachments!.length === 1
                            ? t('table.attachmentsBadgeOne')
                            : t('table.attachmentsBadgeMany', { count: item.attachments!.length })}
                        </span>
                      )}
                      {item.scheduleEnabled && (
                        <span className="inline-flex items-center rounded-full bg-purple-50 px-1.5 py-0.5 text-[11px] font-medium text-purple-700 ring-1 ring-inset ring-purple-200">
                          {t('editor.triggers.badgeScheduled')}
                        </span>
                      )}
                      {item.webhookEnabled && (
                        <span className="inline-flex items-center rounded-full bg-teal-50 px-1.5 py-0.5 text-[11px] font-medium text-teal-700 ring-1 ring-inset ring-teal-200">
                          {t('editor.triggers.badgeWebhook')}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </td>
              <td className="px-4 py-3">
                <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-200">
                  {t(`evalTypePicker.labels.${item.evalType}`, { defaultValue: item.evalType })}
                </span>
              </td>
              <td className="px-4 py-3">
                <ModelsChips models={item.models} />
              </td>
              <td className="px-4 py-3">
                <span className="flex flex-wrap gap-1">
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600"
                    >
                      {tag}
                    </span>
                  ))}
                </span>
              </td>
              <td className="px-4 py-3">
                <LastResultBadge
                  run={byTestCaseId.get(item.id) ?? null}
                  isLoading={lastRunsLoading}
                />
              </td>
              <td className="px-4 py-3">
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                    item.enabled
                      ? 'bg-green-50 text-green-700'
                      : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {item.enabled ? t('table.enabled') : t('table.disabled')}
                </span>
              </td>
              <td className="px-4 py-3">
                <span className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={t('table.openAria', { name: item.name })}
                    onClick={() => onRowClick(item.id)}
                    className="rounded px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors"
                  >
                    {t('table.actions.open')}
                  </button>
                  <button
                    type="button"
                    aria-label={t('table.runAria', { name: item.name })}
                    onClick={() => onRunClick(item.id)}
                    disabled={startingRunOf !== undefined}
                    className="rounded px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 hover:text-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {startingRunOf === item.id ? t('table.actions.starting') : t('table.actions.run')}
                  </button>
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
