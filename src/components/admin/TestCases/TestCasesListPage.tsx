import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { EvalTypeENUM } from '@redbricksoftware/eval-svc-sdk/types';
import { parseEvalSvcError } from '../../../errors/parseEvalSvcError';
import { useOneAtATime } from '../../../hooks/useOneAtATime';
import { useRerunRun } from '../../../hooks/useRerunRun';
import { useTestCasePages } from '../../../hooks/useTestCases';
import { useDebounce } from '../../../hooks/useDebounce';
import { EVAL_SVC_I18N_NS } from '../../../i18n';
import { TestCasesTable } from './TestCasesTable';

const EVAL_TYPE_OPTIONS = Object.values(EvalTypeENUM);

// ─── Component ────────────────────────────────────────────────────────────────

export interface TestCasesListPageProps {
  onCreateNew?: () => void;
}

export function TestCasesListPage({ onCreateNew }: TestCasesListPageProps) {
  const navigate = useNavigate();
  const { t } = useTranslation(EVAL_SVC_I18N_NS);

  const [search, setSearch] = useState('');
  const [evalType, setEvalType] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [enabledOnly, setEnabledOnly] = useState(false);

  const debouncedSearch = useDebounce(search, 300);
  const debouncedTagsInput = useDebounce(tagsInput, 300);
  const tags = debouncedTagsInput
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);

  const { data, isPending, isError, hasNextPage, isFetchingNextPage, fetchNextPage } = useTestCasePages({
    search: debouncedSearch || undefined,
    evalType: evalType || undefined,
    tags: tags.length ? tags : undefined,
    enabledOnly: enabledOnly || undefined,
    limit: 20,
  });
  const allItems = data?.pages.flatMap((page) => page.items) ?? [];

  const run = useRerunRun();
  const oneAtATime = useOneAtATime();
  const runError = run.isError ? parseEvalSvcError(run.error) : null;

  function handleRowClick(id: string) {
    navigate(id);
  }

  function handleRunClick(id: string) {
    oneAtATime((done) => run.mutate({ testCaseId: id }, { onSuccess: () => navigate(`${id}?tab=results`), onSettled: done }));
  }

  function handleCreateNew() {
    if (onCreateNew) {
      onCreateNew();
    } else {
      navigate('new');
    }
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">{t('list.pageTitle')}</h1>
        <button
          type="button"
          onClick={handleCreateNew}
          className="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
        >
          {t('list.newButton')}
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('list.filters.searchPlaceholder')}
          aria-label={t('list.filters.searchPlaceholder')}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 min-w-[200px]"
        />
        <select
          value={evalType}
          onChange={(e) => setEvalType(e.target.value)}
          aria-label={t('list.filters.evalTypeAll')}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          <option value="">{t('list.filters.evalTypeAll')}</option>
          {EVAL_TYPE_OPTIONS.map((type) => (
            <option key={type} value={type}>
              {t(`evalTypePicker.labels.${type}`, { defaultValue: type })}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={tagsInput}
          onChange={(e) => setTagsInput(e.target.value)}
          placeholder={t('list.filters.tagsPlaceholder')}
          aria-label={t('list.filters.tagsPlaceholder')}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 min-w-[180px]"
        />
        <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={enabledOnly}
            onChange={(e) => setEnabledOnly(e.target.checked)}
            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          {t('list.filters.enabledOnly')}
        </label>
      </div>

      {/* Table / states */}
      {isError && (
        <p role="alert" className="text-sm text-red-600">
          {t('list.error')}
        </p>
      )}

      {runError && (
        <p role="alert" className="text-sm text-red-600">
          {runError.status !== null && runError.status < 500 ? runError.message : t('results.errorGeneric')}
        </p>
      )}

      {isPending ? (
        <p className="text-sm text-gray-500">{t('list.loading')}</p>
      ) : allItems.length === 0 && isError ? null : allItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <p className="text-gray-500 text-sm">{t('list.empty.heading')}</p>
          <button
            type="button"
            onClick={handleCreateNew}
            className="mt-2 text-sm text-blue-600 hover:underline"
          >
            {t('list.empty.cta')}
          </button>
        </div>
      ) : (
        <TestCasesTable
          items={allItems}
          onRowClick={handleRowClick}
          onRunClick={handleRunClick}
          startingRunOf={run.isPending ? run.variables.testCaseId : undefined}
        />
      )}

      {/* Load more */}
      {hasNextPage && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => void fetchNextPage()}
            disabled={isFetchingNextPage}
            className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors"
          >
            {t('list.loadMore')}
          </button>
        </div>
      )}
    </div>
  );
}
