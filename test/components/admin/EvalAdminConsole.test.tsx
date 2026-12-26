import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { Link, MemoryRouter, Routes, Route, useLocation } from 'react-router';
import { http, HttpResponse } from 'msw';
import { server } from '../../setup';
import { makeWrapper, makeQueryClient, TEST_CONFIG } from '../../test-utils';
import { EvalAdminConsole } from '../../../src/components/admin/EvalAdminConsole/index';
import { EvalSvcProvider } from '../../../src/provider/EvalSvcProvider';

// Stub all tab components to keep console tests focused on routing/navigation
vi.mock('../../../src/components/admin/TestCaseDetail/EditorTab/index', () => ({
  EditorTab: ({
    mode,
    testCaseId,
    onDirtyChange,
  }: {
    mode: string;
    testCaseId?: string;
    onDirtyChange?: (dirty: boolean) => void;
  }) => (
    <div data-testid="editor-tab">
      Editor stub — {mode} {testCaseId ?? 'new'}
      <button
        type="button"
        data-testid="editor-make-dirty"
        onClick={() => onDirtyChange?.(true)}
      >
        Make dirty
      </button>
    </div>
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
    expect(screen.getByRole('button', { name: 'Test Cases' })).toBeInTheDocument();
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
    expect(screen.getByRole('button', { name: 'Test Cases' })).toBeInTheDocument();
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

  // quality (E17): base-path inference must NOT assume UUID-shaped ids. The
  // Settings tab navigates relative to the mount base and reflects active state
  // via useMatch — verified at a non-root mount and a non-UUID detail id.
  it('navigates to settings relative to a non-root mount and marks it active', async () => {
    server.use(
      http.get('http://test.local/api/test-cases', () =>
        HttpResponse.json({ items: [], nextCursor: null }),
      ),
      http.get('http://test.local/api/test-cases/:id', () =>
        HttpResponse.json({ items: [], nextCursor: null }, { status: 404 }),
      ),
      http.get('http://test.local/api/test-cases/:id/runs', () =>
        HttpResponse.json({ items: [], nextCursor: null }),
      ),
      http.get('http://test.local/api/settings', () =>
        HttpResponse.json({
          judgeModelProvider: 'ANTHROPIC',
          judgeModelId: 'claude-sonnet-4-6',
          ollamaBaseUrl: null,
          hasAnthropicKey: false,
          hasOpenaiKey: false,
          hasGeminiKey: false,
        }),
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
        {/* mount at a NON-uuid detail id to prove no UUID assumption */}
        <MemoryRouter initialEntries={['/admin/eval/tc-abc']}>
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

    const settingsTab = await screen.findByRole('button', { name: 'Settings' });
    // Not active while on the detail page — aria-current is absent, not "false"
    // (it's route-navigation via <nav>/aria-current, not a role=tab widget).
    expect(settingsTab).not.toHaveAttribute('aria-current');

    fireEvent.click(settingsTab);
    expect(currentPath).toBe('/admin/eval/settings');
    expect(screen.getByRole('button', { name: 'Settings' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    // Going back to Test Cases resolves to the mount base, not a stripped prefix.
    fireEvent.click(screen.getByRole('button', { name: 'Test Cases' }));
    expect(currentPath).toBe('/admin/eval');
  });

  // 3-3: the top nav navigates away from the detail route with a plain
  // navigate() — another in-app transition beforeunload never sees, so a dirty
  // editor's edits used to disappear silently.
  describe('unsaved-changes guard on the top nav (3-3)', () => {
    function renderConsoleAtDetail() {
      server.use(
        http.get('http://test.local/api/test-cases', () =>
          HttpResponse.json({ items: [], nextCursor: null }),
        ),
        http.get('http://test.local/api/test-cases/:id/runs', () =>
          HttpResponse.json({ items: [], nextCursor: null }),
        ),
      );
      let currentPath = '';
      function LocationReader() {
        const loc = useLocation();
        currentPath = loc.pathname;
        return null;
      }
      render(
        <EvalSvcProvider config={TEST_CONFIG} queryClient={makeQueryClient()}>
          <MemoryRouter initialEntries={['/admin/eval/tc-abc']}>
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
      return { path: () => currentPath };
    }

    it('confirms before leaving a dirty editor via the top nav', async () => {
      const { path } = renderConsoleAtDetail();
      fireEvent.click(await screen.findByTestId('editor-make-dirty'));

      fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
      expect(screen.getByTestId('discard-confirm')).toBeInTheDocument();
      expect(path()).toBe('/admin/eval/tc-abc');

      fireEvent.click(screen.getByTestId('discard-cancel'));
      expect(path()).toBe('/admin/eval/tc-abc');

      fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
      fireEvent.click(screen.getByTestId('discard-confirm'));
      expect(path()).toBe('/admin/eval/settings');
    });

    it('does not confirm when the editor is pristine', async () => {
      const { path } = renderConsoleAtDetail();
      await screen.findByTestId('editor-tab');

      fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
      expect(screen.queryByTestId('discard-confirm')).toBeNull();
      expect(path()).toBe('/admin/eval/settings');
    });
  });

  it('starts anew for another test case: nothing of the one before stays (eval-svc-ui-003-04)', async () => {
    server.use(http.get('http://test.local/api/test-cases/:id/runs', () => HttpResponse.json({ items: [], nextCursor: null })));
    render(<><Link to="/tc-b">The other one</Link><EvalAdminConsole /></>, { wrapper: makeWrapper({ initialEntries: ['/tc-a'] }) });
    const before = await screen.findByTestId('editor-tab');
    fireEvent.click(screen.getByText('The other one'));
    await waitFor(() => expect(screen.getByTestId('editor-tab')).toHaveTextContent('tc-b'));
    expect(screen.getByTestId('editor-tab')).not.toBe(before);
  });

  it('toggles the Eval AI Copilot drawer from the top nav', async () => {
    server.use(
      http.get('http://test.local/api/test-cases', () =>
        HttpResponse.json({ items: [], nextCursor: null }),
      ),
      http.get('http://test.local/api/ai/status', () =>
        HttpResponse.json({
          enabled: false,
          provider: 'ANTHROPIC',
          model: 'claude-sonnet-4-6',
        }),
      ),
    );

    render(<EvalAdminConsole />, { wrapper: makeWrapper({ initialEntries: ['/'] }) });
    const toggle = screen.getByRole('button', { name: /Toggle Eval AI Copilot/i });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('dialog', { name: 'Eval AI Copilot' })).not.toBeInTheDocument();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(await screen.findByRole('dialog', { name: 'Eval AI Copilot' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Close Eval AI Copilot/i }));
    expect(screen.queryByRole('dialog', { name: 'Eval AI Copilot' })).not.toBeInTheDocument();
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
  });
});
