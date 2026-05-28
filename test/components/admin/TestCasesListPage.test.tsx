import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../../setup';
import { makeWrapper } from '../../test-utils';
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
});
