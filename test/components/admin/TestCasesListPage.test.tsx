import { beforeEach, describe, it, expect, vi } from 'vitest';
import React from 'react';
import { act, render, screen, waitFor, fireEvent } from '@testing-library/react';
import { useLocation } from 'react-router';
import { http, HttpResponse } from 'msw';
import { server } from '../../setup';
import { makeQueryClient, makeWrapper } from '../../test-utils';
import { cacheKeys } from '../../../src/hooks/cacheKeys';
import { TestCasesListPage } from '../../../src/components/admin/TestCases/TestCasesListPage';

// Mock LastResultBadge to avoid hook dependency in table
vi.mock('../../../src/components/admin/TestCases/LastResultBadge', () => ({
  LastResultBadge: ({ testCaseId }: { testCaseId: string }) => (
    <span data-testid={`last-result-${testCaseId}`}>—</span>
  ),
}));

const TEST_CASE = {
  id: 'tc1',
  name: 'Invoice Extraction',
  description: null,
  systemPrompt: 's',
  userPrompt: 'u',
  inputData: 'd',
  evalType: 'JSON_EXACT',
  expectedJson: {},
  evalPrompt: null,
  models: [{ provider: 'ANTHROPIC', modelId: 'claude-opus-4-7' }],
  fieldOverrides: null,
  tags: ['billing'],
  enabled: true,
  createdBy: null,
  updatedBy: null,
  createdAt: '2026-05-22T00:00:00Z',
  updatedAt: '2026-05-22T00:00:00Z',
};

describe('TestCasesListPage', () => {
  beforeEach(() => server.use(http.get('http://test.local/api/runs/latest', () => HttpResponse.json([]))));

  it('renders the page title', async () => {
    server.use(
      http.get('http://test.local/api/test-cases', () =>
        HttpResponse.json({ items: [], nextCursor: null }),
      ),
    );
    render(<TestCasesListPage />, { wrapper: makeWrapper() });
    expect(screen.getByText('Test Cases')).toBeInTheDocument();
  });

  it('renders test case rows from API response', async () => {
    server.use(
      http.get('http://test.local/api/test-cases', () =>
        HttpResponse.json({ items: [TEST_CASE], nextCursor: null }),
      ),
    );
    render(<TestCasesListPage />, { wrapper: makeWrapper() });
    await waitFor(() => expect(screen.getByText('Invoice Extraction')).toBeInTheDocument());
  });

  it('shows empty state when no test cases', async () => {
    server.use(
      http.get('http://test.local/api/test-cases', () =>
        HttpResponse.json({ items: [], nextCursor: null }),
      ),
    );
    render(<TestCasesListPage />, { wrapper: makeWrapper() });
    await waitFor(() => expect(screen.getByText('No test cases yet.')).toBeInTheDocument());
  });

  it('passes search param to API after debounce', async () => {
    let capturedUrl = '';
    server.use(
      http.get('http://test.local/api/test-cases', ({ request }) => {
        capturedUrl = request.url;
        return HttpResponse.json({ items: [], nextCursor: null });
      }),
    );
    render(<TestCasesListPage />, { wrapper: makeWrapper() });

    const searchInput = screen.getByPlaceholderText(/search by name/i);
    fireEvent.change(searchInput, { target: { value: 'invoice' } });

    // Wait for debounce (300ms) + query
    await waitFor(
      () => {
        expect(capturedUrl).toContain('search=invoice');
      },
      { timeout: 1000 },
    );
  });

  it('passes evalType filter to API', async () => {
    let capturedUrl = '';
    server.use(
      http.get('http://test.local/api/test-cases', ({ request }) => {
        capturedUrl = request.url;
        return HttpResponse.json({ items: [], nextCursor: null });
      }),
    );
    render(<TestCasesListPage />, { wrapper: makeWrapper() });

    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'JSON_EXACT' } });

    await waitFor(() => {
      expect(capturedUrl).toContain('evalType=JSON_EXACT');
    });
  });

  it('calls onCreateNew prop when + New Test Case is clicked', async () => {
    const onCreateNew = vi.fn();
    server.use(
      http.get('http://test.local/api/test-cases', () =>
        HttpResponse.json({ items: [], nextCursor: null }),
      ),
    );
    render(<TestCasesListPage onCreateNew={onCreateNew} />, { wrapper: makeWrapper() });
    fireEvent.click(screen.getByText('+ New Test Case'));
    expect(onCreateNew).toHaveBeenCalled();
  });

  it('shows Load more button when nextCursor is present', async () => {
    server.use(
      http.get('http://test.local/api/test-cases', () =>
        HttpResponse.json({ items: [TEST_CASE], nextCursor: 'cursor123' }),
      ),
    );
    render(<TestCasesListPage />, { wrapper: makeWrapper() });
    await waitFor(() => expect(screen.getByText('Load more')).toBeInTheDocument());
  });

  // quality: the PAGE_RECEIVED stale-guard previously dispatched the reducer's
  // own filterKey, so it could never reject a page from a superseded filter.
  // Changing the filter must reset the list to ONLY the new filter's rows —
  // the prior filter's rows must not survive.
  it('resets the list when the filter changes (no stale rows merge in)', async () => {
    const NEW_CASE = { ...TEST_CASE, id: 'tc2', name: 'Receipt Parsing' };
    server.use(
      http.get('http://test.local/api/test-cases', ({ request }) => {
        const url = new URL(request.url);
        const search = url.searchParams.get('search');
        if (search === 'receipt') {
          return HttpResponse.json({ items: [NEW_CASE], nextCursor: null });
        }
        return HttpResponse.json({ items: [TEST_CASE], nextCursor: null });
      }),
    );
    render(<TestCasesListPage />, { wrapper: makeWrapper() });

    await waitFor(() => expect(screen.getByText('Invoice Extraction')).toBeInTheDocument());

    fireEvent.change(screen.getByPlaceholderText(/search by name/i), {
      target: { value: 'receipt' },
    });

    await waitFor(() => expect(screen.getByText('Receipt Parsing')).toBeInTheDocument());
    // The previous filter's row must be gone — list reset on filter change.
    expect(screen.queryByText('Invoice Extraction')).toBeNull();
  });

  it('drops a row that is gone after a refresh, on every loaded page (eval-svc-ui-003-01)', async () => {
    const qc = makeQueryClient();
    const row = (id: string) => ({ ...TEST_CASE, id, name: `Case ${id}` });
    let isDeleted = false;
    server.use(
      http.get('http://test.local/api/test-cases', ({ request }) =>
        new URL(request.url).searchParams.get('cursor') === 'c2'
          ? HttpResponse.json({ items: [row('3')], nextCursor: null })
          : HttpResponse.json({ items: isDeleted ? [row('1')] : [row('1'), row('2')], nextCursor: 'c2' }),
      ),
    );
    render(<TestCasesListPage />, { wrapper: makeWrapper({ queryClient: qc }) });
    fireEvent.click(await screen.findByText('Load more'));
    expect(await screen.findByText('Case 3')).toBeInTheDocument();
    expect(screen.getByText('Case 2')).toBeInTheDocument();

    isDeleted = true;
    await act(() => qc.invalidateQueries({ queryKey: cacheKeys.testCases.all }));
    await waitFor(() => expect(screen.queryByText('Case 2')).toBeNull());
    expect(screen.getByText('Case 1')).toBeInTheDocument();
    expect(screen.getByText('Case 3')).toBeInTheDocument();
  });

  it('Run starts a run before it opens the results, and says when it could not (eval-svc-ui-003-03)', async () => {
    let runs = 0;
    server.use(
      http.get('http://test.local/api/test-cases', () => HttpResponse.json({ items: [TEST_CASE], nextCursor: null })),
      http.post('http://test.local/api/test-cases/tc1/run', () => {
        runs += 1;
        return runs === 1 ? HttpResponse.json({ message: 'Test case has no models configured.' }, { status: 400 }) : HttpResponse.json({ runId: 'r1' });
      }),
    );
    let path = '';
    function Path() {
      const { pathname, search } = useLocation();
      path = pathname + search;
      return null;
    }
    render(<><TestCasesListPage /><Path /></>, { wrapper: makeWrapper() });
    fireEvent.click(await screen.findByRole('button', { name: /run.*Invoice Extraction/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Test case has no models configured.');
    expect(path).toBe('/');

    fireEvent.click(screen.getByRole('button', { name: /run.*Invoice Extraction/i }));
    await waitFor(() => expect(path).toBe('/tc1?tab=results'));
    expect(runs).toBe(2);
  });

  it('starts one run for two clicks, and none for another row while it starts (eval-svc-ui-003-03, eval-svc-ui-928-03)', async () => {
    const started: string[] = [];
    let answer = () => {};
    server.use(
      http.get('http://test.local/api/test-cases', () => HttpResponse.json({ items: [TEST_CASE, { ...TEST_CASE, id: 'tc2', name: 'Other' }], nextCursor: null })),
      http.post('http://test.local/api/test-cases/:id/run', async ({ params }) => {
        started.push(String(params.id));
        await new Promise<void>((resolve) => { answer = resolve; });
        return HttpResponse.json({ message: 'later' }, { status: 400 });
      }),
    );
    render(<TestCasesListPage />, { wrapper: makeWrapper() });
    const button = await screen.findByRole('button', { name: /run.*Invoice Extraction/i });
    act(() => { button.click(); button.click(); });
    await waitFor(() => expect(started).toEqual(['tc1']));
    expect(button).toBeDisabled();
    expect(screen.getByRole('button', { name: /run.*Other/i })).toBeDisabled();
    answer();
    await waitFor(() => expect(button).not.toBeDisabled());
    expect(started).toEqual(['tc1']);
  });
});
