import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router';
import { http, HttpResponse } from 'msw';
import { server } from '../../setup';
import { makeWrapper, makeQueryClient, TEST_CONFIG } from '../../test-utils';
import { EvalAdminConsole } from '../../../src/components/admin/EvalAdminConsole/index';
import { EvalSvcProvider } from '../../../src/provider/EvalSvcProvider';

// Stub all tab components to keep console tests focused on routing/navigation
vi.mock('../../../src/components/admin/TestCaseDetail/EditorTab/index', () => ({
  EditorTab: ({ mode, testCaseId }: { mode: string; testCaseId?: string }) => (
    <div data-testid="editor-tab">Editor stub — {mode} {testCaseId ?? 'new'}</div>
  ),
}));

vi.mock('../../../src/components/admin/TestCaseDetail/ResultsTab/index', () => ({
  ResultsTab: () => <div data-testid="results-tab">Results stub</div>,
}));

vi.mock('../../../src/components/admin/TestCaseDetail/HistoryTab/index', () => ({
  HistoryTab: () => <div data-testid="history-tab">History stub</div>,
}));

// Mock LastResultBadge
vi.mock('../../../src/components/admin/TestCases/LastResultBadge', () => ({
  LastResultBadge: () => <span>—</span>,
}));

// Mock useLatestRunForTestCase to avoid unhandled request issues in detail page
vi.mock('../../../src/hooks/useLatestRunForTestCase', () => ({
  useLatestRunForTestCase: () => ({ data: null, isLoading: false }),
}));

describe('EvalAdminConsole', () => {
  it('renders the Test Cases tab', async () => {
    server.use(
      http.get('http://test.local/api/test-cases', () =>
        HttpResponse.json({ items: [], nextCursor: null }),
      ),
    );
    render(<EvalAdminConsole />, { wrapper: makeWrapper({ initialEntries: ['/'] }) });
    expect(screen.getByRole('tab', { name: 'Test Cases' })).toBeInTheDocument();
  });

  it('renders the list page at /', async () => {
    server.use(
      http.get('http://test.local/api/test-cases', () =>
        HttpResponse.json({ items: [], nextCursor: null }),
      ),
    );
    render(<EvalAdminConsole />, { wrapper: makeWrapper({ initialEntries: ['/'] }) });
    // "Test Cases" appears in both the tab and the page h1 — use heading role to be specific
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Test Cases' })).toBeInTheDocument());
    expect(screen.getByText('+ New Test Case')).toBeInTheDocument();
  });

  it('renders the create detail page at /new', async () => {
    render(<EvalAdminConsole />, {
      wrapper: makeWrapper({ initialEntries: ['/new'] }),
    });
    // In create mode, Editor tab should be active
    expect(screen.getByTestId('editor-tab')).toBeInTheDocument();
  });

  it('renders the detail page at /:id', async () => {
    render(<EvalAdminConsole />, {
      wrapper: makeWrapper({ initialEntries: ['/tc-abc'] }),
    });
    expect(screen.getByTestId('editor-tab')).toBeInTheDocument();
  });

  it('renders NotAuthorized when requirePermission is false', () => {
    server.use(
      http.get('http://test.local/api/test-cases', () =>
        HttpResponse.json({ items: [], nextCursor: null }),
      ),
    );
    render(<EvalAdminConsole requirePermission={false} />, {
      wrapper: makeWrapper({ initialEntries: ['/'] }),
    });
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/do not have access/i)).toBeInTheDocument();
  });

  it('renders normally when requirePermission is not provided', async () => {
    server.use(
      http.get('http://test.local/api/test-cases', () =>
        HttpResponse.json({ items: [], nextCursor: null }),
      ),
    );
    render(<EvalAdminConsole />, { wrapper: makeWrapper({ initialEntries: ['/'] }) });
    // Should render the console, not the not-authorized screen
    await waitFor(() => expect(screen.queryByText(/do not have access/i)).not.toBeInTheDocument());
    expect(screen.getByRole('tab', { name: 'Test Cases' })).toBeInTheDocument();
  });

  it('navigates within its mount path when mounted at a non-root prefix', async () => {
    server.use(
      http.get('http://test.local/api/test-cases', () =>
        HttpResponse.json({ items: [], nextCursor: null }),
      ),
    );

    let currentPath = '';

    function LocationReader() {
      const loc = useLocation();
      currentPath = loc.pathname;
      return null;
    }

    const qc = makeQueryClient();

    render(
      <EvalSvcProvider config={TEST_CONFIG} queryClient={qc}>
        <MemoryRouter initialEntries={['/admin/eval']}>
          <Routes>
            <Route
              path="/admin/eval/*"
              element={
                <>
                  <EvalAdminConsole />
                  <LocationReader />
                </>
              }
            />
          </Routes>
        </MemoryRouter>
      </EvalSvcProvider>,
    );

    // Wait for the list page to appear, then click "+ New Test Case"
    await waitFor(() => expect(screen.getByText('+ New Test Case')).toBeInTheDocument());
    fireEvent.click(screen.getByText('+ New Test Case'));

    expect(currentPath).toBe('/admin/eval/new');
  });
});
