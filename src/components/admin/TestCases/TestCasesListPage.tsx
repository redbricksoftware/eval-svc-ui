import React, { useState, useReducer, useEffect } from 'react';
import { useNavigate } from 'react-router';
import type { TestCaseDTO } from '@kineticflux/shared-dto/eval/test-case.dto';
import { EvalTypeENUM } from '@kineticflux/shared-dto/enums/eval-type.enum';
import type { TestCasesListArgs } from '../../../hooks/useTestCases';
import { useTestCases } from '../../../hooks/useTestCases';
import { TestCasesTable } from './TestCasesTable';

const STRINGS = {
  pageTitle: 'Test Cases',
  newButton: '+ New Test Case',
  filters: {
    searchPlaceholder: 'Search by name…',
    evalTypeAll: 'All eval types',
    tagsPlaceholder: 'Tags (comma-separated)',
    enabledOnly: 'Enabled only',
  },
  loadMore: 'Load more',
  empty: {
    heading: 'No test cases yet.',
    cta: 'Create your first.',
  },
  loading: 'Loading…',
  error: 'Failed to load test cases.',
};

const EVAL_TYPE_OPTIONS = Object.values(EvalTypeENUM);

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

// ─── Pagination reducer ───────────────────────────────────────────────────────
// Using useReducer keeps all state transitions in one place and avoids
// calling setState() directly inside an effect body.

interface PaginationState {
  cursor: string | undefined;
  allItems: TestCaseDTO[];
  filterKey: string;
}

type PaginationAction =
  | { type: 'FILTER_CHANGED'; filterKey: string }
  | { type: 'PAGE_RECEIVED'; items: TestCaseDTO[]; filterKey: string }
  | { type: 'LOAD_MORE'; nextCursor: string };

function paginationReducer(state: PaginationState, action: PaginationAction): PaginationState {
  switch (action.type) {
    case 'FILTER_CHANGED': {
      if (state.filterKey === action.filterKey) return state;
      return { cursor: undefined, allItems: [], filterKey: action.filterKey };
    }
    case 'PAGE_RECEIVED': {
      if (state.filterKey !== action.filterKey) return state;
      const existingIds = new Set(state.allItems.map((i) => i.id));
      const incoming = action.items.filter((i) => !existingIds.has(i.id));
      if (!incoming.length) return state;
      return { ...state, allItems: [...state.allItems, ...incoming] };
    }
    case 'LOAD_MORE': {
      return { ...state, cursor: action.nextCursor };
    }
    default:
      return state;
  }
}

// ─── Component ────────────────────────────────────────────────────────────────

export interface TestCasesListPageProps {
  onCreateNew?: () => void;
}

export function TestCasesListPage({ onCreateNew }: TestCasesListPageProps) {
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [evalType, setEvalType] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [enabledOnly, setEnabledOnly] = useState(false);

  const debouncedSearch = useDebounce(search, 300);
  const tags = tagsInput
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  const filterKey = `${debouncedSearch}|${evalType}|${tags.join(',')}|${enabledOnly}`;

  const [pagination, dispatch] = useReducer(paginationReducer, {
    cursor: undefined,
    allItems: [],
    filterKey,
  });

  // Notify reducer when filters change
  useEffect(() => {
    dispatch({ type: 'FILTER_CHANGED', filterKey });
  }, [filterKey]);

  const queryArgs: TestCasesListArgs = {
    search: debouncedSearch || undefined,
    evalType: evalType || undefined,
    tags: tags.length ? tags : undefined,
    enabledOnly: enabledOnly || undefined,
    limit: 20,
    cursor: pagination.cursor,
  };

  const { data, isLoading, isError } = useTestCases(queryArgs);

  // Append incoming page to accumulated list. Dispatch the DERIVED filterKey
  // (the closure value computed from the live filter inputs) — NOT
  // pagination.filterKey. Dispatching the reducer's own state value made the
  // PAGE_RECEIVED stale-guard tautological (state.filterKey vs itself), so a
  // page fetched under a superseded filter could merge into the new list.
  // react-query keys responses by queryArgs, so `data` always corresponds to
  // the current filterKey; FILTER_CHANGED bumps state.filterKey first, and the
  // reducer rejects any PAGE_RECEIVED whose filterKey no longer matches.
  useEffect(() => {
    if (data?.items) {
      dispatch({ type: 'PAGE_RECEIVED', items: data.items, filterKey });
    }
    // data.items identity changes when a new page arrives — that's our trigger.
    // filterKey is included so a page is only merged under its own filter.
  }, [data?.items, filterKey]);

  function handleRowClick(id: string) {
    navigate(id);
  }

  function handleRunClick(id: string) {
    navigate(`${id}?tab=results`);
  }

  function handleCreateNew() {
    if (onCreateNew) {
      onCreateNew();
    } else {
      navigate('new');
    }
  }

  function handleLoadMore() {
    if (data?.nextCursor) {
      dispatch({ type: 'LOAD_MORE', nextCursor: data.nextCursor });
    }
  }

  const allItems = pagination.allItems;

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">{STRINGS.pageTitle}</h1>
        <button
          type="button"
          onClick={handleCreateNew}
          className="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
        >
          {STRINGS.newButton}
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={STRINGS.filters.searchPlaceholder}
          aria-label={STRINGS.filters.searchPlaceholder}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 min-w-[200px]"
        />
        <select
          value={evalType}
          onChange={(e) => setEvalType(e.target.value)}
          aria-label={STRINGS.filters.evalTypeAll}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          <option value="">{STRINGS.filters.evalTypeAll}</option>
          {EVAL_TYPE_OPTIONS.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={tagsInput}
          onChange={(e) => setTagsInput(e.target.value)}
          placeholder={STRINGS.filters.tagsPlaceholder}
          aria-label={STRINGS.filters.tagsPlaceholder}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 min-w-[180px]"
        />
        <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={enabledOnly}
            onChange={(e) => setEnabledOnly(e.target.checked)}
            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          {STRINGS.filters.enabledOnly}
        </label>
      </div>

      {/* Table / states */}
      {isError && (
        <p role="alert" className="text-sm text-red-600">
          {STRINGS.error}
        </p>
      )}

      {isLoading && allItems.length === 0 ? (
        <p className="text-sm text-gray-500">{STRINGS.loading}</p>
      ) : allItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <p className="text-gray-500 text-sm">{STRINGS.empty.heading}</p>
          <button
            type="button"
            onClick={handleCreateNew}
            className="mt-2 text-sm text-blue-600 hover:underline"
          >
            {STRINGS.empty.cta}
          </button>
        </div>
      ) : (
        <TestCasesTable
          items={allItems}
          onRowClick={handleRowClick}
          onRunClick={handleRunClick}
        />
      )}

      {/* Load more */}
      {data?.nextCursor && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleLoadMore}
            disabled={isLoading}
            className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors"
          >
            {STRINGS.loadMore}
          </button>
        </div>
      )}
    </div>
  );
}
