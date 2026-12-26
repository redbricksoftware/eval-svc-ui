import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useTestCases } from '../../../hooks/useTestCases';
import { useSuiteSummary } from '../../../hooks/useSuiteSummary';
import { EVAL_SVC_I18N_NS } from '../../../i18n';

export function SuitesPage() {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  const testCases = useTestCases({ limit: 100 });
  const [tagInput, setTagInput] = useState('');
  const [activeTag, setActiveTag] = useState('');

  const discoveredTags = useMemo(() => {
    const set = new Set<string>();
    for (const tc of testCases.data?.items ?? []) {
      for (const tag of tc.tags ?? []) {
        if (tag.trim()) set.add(tag.trim());
      }
    }
    return Array.from(set).sort();
  }, [testCases.data]);

  const effectiveTag = activeTag || discoveredTags[0] || '';
  const summary = useSuiteSummary(effectiveTag);

  function handleLoad(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = tagInput.trim();
    if (trimmed) setActiveTag(trimmed);
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-8 space-y-6" data-testid="suites-page">
      <header>
        <h1 className="text-2xl font-semibold text-gray-900">{t('suites.title')}</h1>
        <p className="mt-1 text-sm text-gray-600">{t('suites.subtitle')}</p>
      </header>

      <section className="rounded-lg border border-gray-200 bg-white p-5 space-y-4">
        <form onSubmit={handleLoad} className="flex flex-wrap items-end gap-2">
          <label className="block text-xs font-medium text-gray-700">
            {t('suites.tagInputLabel')}
            <input
              placeholder={t('suites.tagInputPlaceholder')}
              className="mt-1 block h-9 w-64 rounded-md border border-gray-300 px-3 text-sm"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
            />
          </label>
          <button
            type="submit"
            disabled={!tagInput.trim()}
            className="h-9 cursor-pointer rounded-md bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {t('suites.loadSummary')}
          </button>
        </form>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-gray-600">{t('suites.discoveredTags')}</p>
          {discoveredTags.length === 0 ? (
            <p className="text-xs text-gray-500">{t('suites.noTags')}</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {discoveredTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    setActiveTag(tag);
                    setTagInput(tag);
                  }}
                  className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium border ${
                    effectiveTag === tag
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {effectiveTag && (
        <section className="rounded-lg border border-gray-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-gray-900">{effectiveTag}</h2>
            {summary.data && (
              <div className="flex gap-4 text-xs text-gray-600">
                <span>
                  {t('suites.stats.testCases')}: <strong>{summary.data.testCaseCount}</strong>
                </span>
                <span>
                  {t('suites.stats.latestRuns')}: <strong>{summary.data.latestRunCount}</strong>
                </span>
              </div>
            )}
          </div>

          {summary.isLoading && (
            <p className="text-sm text-gray-500">{t('suites.loading')}</p>
          )}
          {summary.isError && (
            <p role="alert" className="text-sm text-red-700">
              {t('suites.error')}
            </p>
          )}
          {summary.data && summary.data.models.length === 0 && (
            <p className="text-sm text-gray-500">
              {t('suites.emptySummary', { tag: effectiveTag })}
            </p>
          )}
          {summary.data && summary.data.models.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase text-gray-500">
                  <tr>
                    <th className="py-2 pr-3">{t('suites.columns.model')}</th>
                    <th className="py-2 pr-3 text-right">{t('suites.columns.cells')}</th>
                    <th className="py-2 pr-3 text-right">{t('suites.columns.passRate')}</th>
                    <th className="py-2 pr-3 text-right">{t('suites.columns.errorRate')}</th>
                    <th className="py-2 pr-3 text-right">{t('suites.columns.avgLatency')}</th>
                    <th className="py-2 text-right">{t('suites.columns.totalCost')}</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.data.models.map((m) => (
                    <tr key={`${m.provider}:${m.modelId}`} className="border-t border-gray-200">
                      <td className="py-2 pr-3 font-mono text-xs">
                        {m.provider}/{m.modelId}
                      </td>
                      <td className="py-2 pr-3 text-right">
                        {m.passedCells} / {m.failedCells} / {m.erroredCells}
                      </td>
                      <td className="py-2 pr-3 text-right">
                        {(m.passRate * 100).toFixed(1)}%
                      </td>
                      <td className="py-2 pr-3 text-right">
                        {(m.errorRate * 100).toFixed(1)}%
                      </td>
                      <td className="py-2 pr-3 text-right">
                        {Math.round(m.avgLatencyMs)}ms
                      </td>
                      <td className="py-2 text-right">
                        ${m.totalCostUsd.toFixed(4)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
