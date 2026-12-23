import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation, useParams } from 'react-router';
import { makeQueryClient, makeWrapper, TEST_CONFIG } from '../../test-utils';
import { EvalSvcProvider } from '../../../src/provider/EvalSvcProvider';
import { TestCaseDetailPage } from '../../../src/components/admin/TestCaseDetail/TestCaseDetailPage';

// Mock useLatestRunForTestCase
vi.mock('../../../src/hooks/useLatestRunForTestCase', () => ({
  useLatestRunForTestCase: vi.fn(),
}));

// Mock useRunHistory — used by TestCaseDetailPage to determine if History tab should be enabled
vi.mock('../../../src/hooks/useRunHistory', () => ({
  useRunHistory: vi.fn().mockReturnValue({
    data: { pages: [{ items: [{ id: 'run1' }], nextCursor: null }] },
    isLoading: false,
    fetchNextPage: vi.fn(),
    hasNextPage: false,
    isFetchingNextPage: false,
  }),
}));

// Mock the real tab components (Subagent 3b's implementations) to keep tests
// focused on the shell behaviour (tab switching, routing, onSaveAndRun callback).
vi.mock('../../../src/components/admin/TestCaseDetail/EditorTab/index', () => {
  // Stateful stub so we can assert the editor's local state survives a tab
  // switch (i.e. EditorTab is hidden, not unmounted).
  const StubEditor = ({
    testCaseId,
    mode,
    onSaveAndRun,
    onCloneSuccess,
    onDirtyChange,
  }: {
    testCaseId: string | undefined;
    mode: string;
    onSaveAndRun: (runId: string, tcId: string) => void;
    onCloneSuccess?: (id: string) => void;
    onDirtyChange?: (dirty: boolean) => void;
  }) => {
    const [draft, setDraft] = React.useState('');
    return (
      <div data-testid="editor-tab">
        Editor stub — {mode} {testCaseId ?? 'new'}
        <input
          data-testid="editor-draft"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button type="button" onClick={() => onSaveAndRun('run-from-save', testCaseId ?? 'new-id')}>
          Trigger save and run
        </button>
        <button type="button" onClick={() => onCloneSuccess?.('tc2')}>
          Trigger clone
        </button>
        <button
          type="button"
          data-testid="editor-make-dirty"
          onClick={() => onDirtyChange?.(true)}
        >
          Make dirty
        </button>
        <button
          type="button"
          data-testid="editor-make-clean"
          onClick={() => onDirtyChange?.(false)}
        >
          Make clean
        </button>
      </div>
    );
  };
  return { EditorTab: StubEditor };
});

vi.mock('../../../src/components/admin/TestCaseDetail/ResultsTab/index', () => ({
  ResultsTab: ({
    runId,
    onRerunAll,
  }: {
    runId: string;
    onRerunAll?: (newRunId: string) => void;
  }) => (
    <div data-testid="results-tab">
      Results stub — {runId}
      <button
        type="button"
        data-testid="results-rerun-all"
        onClick={() => onRerunAll?.('run-from-rerun-all')}
      >
        Trigger rerun all
      </button>
    </div>
  ),
}));

vi.mock('../../../src/components/admin/TestCaseDetail/HistoryTab/index', () => ({
  HistoryTab: ({ testCaseId }: { testCaseId: string }) => (
    <div data-testid="history-tab">History stub — {testCaseId}</div>
  ),
}));

import { useLatestRunForTestCase } from '../../../src/hooks/useLatestRunForTestCase';

const mockUseLatestRun = useLatestRunForTestCase as ReturnType<typeof vi.fn>;

function makeRun(overrides = {}) {
  return {
    id: 'run1',
    testCaseId: 'tc1',
    testCaseSnapshot: {},
    kind: 'MANUAL',
    triggeredByUserId: null,
    status: 'COMPLETED',
    totalCells: 2,
    completedCells: 2,
    passedCells: 2,
    failedCells: 0,
    erroredCells: 0,
    totalCostUsd: 0,
    startedAt: null,
    completedAt: null,
    createdAt: '2026-05-22T00:00:00Z',
    ...overrides,
  };
}

describe('TestCaseDetailPage', () => {
  beforeEach(() => {
    mockUseLatestRun.mockReturnValue({ data: null, isLoading: false });
  });

  it('defaults to Editor tab', () => {
    render(<TestCaseDetailPage testCaseId="tc1" />, {
      wrapper: makeWrapper({ initialEntries: ['/tc1'] }),
    });
    expect(screen.getByTestId('editor-tab')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Editor' })).toHaveAttribute('aria-selected', 'true');
  });

  it('switches to Results tab on click', () => {
    // Give a latestRun so there's a runId to pass
    mockUseLatestRun.mockReturnValue({
      data: makeRun({ id: 'run1' }),
      isLoading: false,
    });
    render(<TestCaseDetailPage testCaseId="tc1" />, {
      wrapper: makeWrapper({ initialEntries: ['/tc1'] }),
    });
    fireEvent.click(screen.getByRole('tab', { name: 'Results' }));
    expect(screen.getByTestId('results-tab')).toBeInTheDocument();
  });

  it('switches to History tab on click', () => {
    render(<TestCaseDetailPage testCaseId="tc1" />, {
      wrapper: makeWrapper({ initialEntries: ['/tc1'] }),
    });
    fireEvent.click(screen.getByRole('tab', { name: 'History' }));
    expect(screen.getByTestId('history-tab')).toBeInTheDocument();
  });

  it('disables Results and History tabs in create mode', () => {
    render(<TestCaseDetailPage testCaseId={undefined} mode="create" />, {
      wrapper: makeWrapper({ initialEntries: ['/new'] }),
    });
    expect(screen.getByRole('tab', { name: 'Results' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('tab', { name: 'History' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('shows live badge on Results tab when run is RUNNING', () => {
    mockUseLatestRun.mockReturnValue({
      data: makeRun({ status: 'RUNNING' }),
      isLoading: false,
    });
    render(<TestCaseDetailPage testCaseId="tc1" />, {
      wrapper: makeWrapper({ initialEntries: ['/tc1'] }),
    });
    expect(screen.getByText('live')).toBeInTheDocument();
  });

  it('does not show live badge when run is COMPLETED', () => {
    mockUseLatestRun.mockReturnValue({
      data: makeRun({ status: 'COMPLETED' }),
      isLoading: false,
    });
    render(<TestCaseDetailPage testCaseId="tc1" />, {
      wrapper: makeWrapper({ initialEntries: ['/tc1'] }),
    });
    expect(screen.queryByText('live')).not.toBeInTheDocument();
  });

  it('shows editor tab in create mode', () => {
    render(<TestCaseDetailPage testCaseId={undefined} mode="create" />, {
      wrapper: makeWrapper({ initialEntries: ['/new'] }),
    });
    expect(screen.getByTestId('editor-tab')).toBeInTheDocument();
    expect(screen.getByText(/create/i)).toBeInTheDocument();
  });

  it('tab switching updates aria-selected', () => {
    render(<TestCaseDetailPage testCaseId="tc1" />, {
      wrapper: makeWrapper({ initialEntries: ['/tc1'] }),
    });

    // Start on editor
    expect(screen.getByRole('tab', { name: 'Editor' })).toHaveAttribute('aria-selected', 'true');

    // Switch to history
    fireEvent.click(screen.getByRole('tab', { name: 'History' }));
    expect(screen.getByRole('tab', { name: 'History' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Editor' })).toHaveAttribute('aria-selected', 'false');
  });

  it('onSaveAndRun flips to results tab and passes runId', () => {
    mockUseLatestRun.mockReturnValue({ data: null, isLoading: false });
    render(<TestCaseDetailPage testCaseId="tc1" />, {
      wrapper: makeWrapper({ initialEntries: ['/tc1'] }),
    });

    // Trigger save and run from the editor stub
    fireEvent.click(screen.getByText('Trigger save and run'));

    // Should now be on results tab
    expect(screen.getByRole('tab', { name: 'Results' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('results-tab')).toBeInTheDocument();
    expect(screen.getByText(/run-from-save/)).toBeInTheDocument();
  });

  // HIGH: switching tabs used to unmount EditorTab, silently discarding
  // unsaved form state. EditorTab must stay mounted (hidden) so its local
  // state survives a round-trip to History and back.
  it('preserves unsaved editor state when switching to History and back', () => {
    render(<TestCaseDetailPage testCaseId="tc1" />, {
      wrapper: makeWrapper({ initialEntries: ['/tc1'] }),
    });

    const draft = screen.getByTestId('editor-draft') as HTMLInputElement;
    fireEvent.change(draft, { target: { value: 'unsaved work' } });
    expect((screen.getByTestId('editor-draft') as HTMLInputElement).value).toBe('unsaved work');

    // Go to History, then back to Editor.
    fireEvent.click(screen.getByRole('tab', { name: 'History' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Editor' }));

    // The same input still holds the edit — EditorTab was never unmounted.
    expect((screen.getByTestId('editor-draft') as HTMLInputElement).value).toBe('unsaved work');
  });

  it('onRerunAll updates activeRunId so the new run is rendered', () => {
    mockUseLatestRun.mockReturnValue({ data: makeRun({ id: 'latest-run' }), isLoading: false });
    render(<TestCaseDetailPage testCaseId="tc1" />, {
      wrapper: makeWrapper({ initialEntries: ['/tc1?tab=results'] }),
    });

    // Starts pointing at the latest run from useLatestRunForTestCase
    expect(screen.getByText(/Results stub — latest-run/)).toBeInTheDocument();

    // Re-run all in the ResultsTab should swap activeRunId to the new run
    fireEvent.click(screen.getByTestId('results-rerun-all'));

    expect(screen.getByText(/Results stub — run-from-rerun-all/)).toBeInTheDocument();
  });

  // 3-3: beforeunload does not fire on SPA navigation, so the in-page Back
  // link discarded unsaved edits silently. The page now confirms first, and
  // re-publishes the editor's dirty state so the host can block route-level
  // navigation of its own.
  describe('unsaved-changes navigation guard (3-3)', () => {
    function renderInRouter(props: Partial<React.ComponentProps<typeof TestCaseDetailPage>> = {}) {
      return render(
        <EvalSvcProvider config={TEST_CONFIG} queryClient={makeQueryClient()}>
          <MemoryRouter initialEntries={['/admin/eval/tc1']}>
            <Routes>
              <Route path="/admin/eval" element={<div data-testid="list-page">List</div>} />
              <Route
                path="/admin/eval/:id"
                element={<TestCaseDetailPage testCaseId="tc1" {...props} />}
              />
            </Routes>
          </MemoryRouter>
        </EvalSvcProvider>,
      );
    }

    it('navigates straight away when the editor is pristine', () => {
      renderInRouter();
      fireEvent.click(screen.getByRole('link', { name: /back to test cases list/i }));
      expect(screen.getByTestId('list-page')).toBeInTheDocument();
    });

    it('asks for confirmation instead of navigating when the editor is dirty', () => {
      renderInRouter();
      fireEvent.click(screen.getByTestId('editor-make-dirty'));
      fireEvent.click(screen.getByRole('link', { name: /back to test cases list/i }));

      expect(screen.getByTestId('discard-confirm')).toBeInTheDocument();
      expect(screen.queryByTestId('list-page')).toBeNull();
    });

    it('keeps the user on the page when the discard prompt is dismissed', () => {
      renderInRouter();
      fireEvent.click(screen.getByTestId('editor-make-dirty'));
      fireEvent.click(screen.getByRole('link', { name: /back to test cases list/i }));
      fireEvent.click(screen.getByTestId('discard-cancel'));

      expect(screen.queryByTestId('list-page')).toBeNull();
      expect(screen.getByTestId('editor-tab')).toBeInTheDocument();
    });

    it('navigates once the discard is confirmed', () => {
      renderInRouter();
      fireEvent.click(screen.getByTestId('editor-make-dirty'));
      fireEvent.click(screen.getByRole('link', { name: /back to test cases list/i }));
      fireEvent.click(screen.getByTestId('discard-confirm'));

      expect(screen.getByTestId('list-page')).toBeInTheDocument();
    });

    it('stops prompting once the editor reports itself clean again', () => {
      renderInRouter();
      fireEvent.click(screen.getByTestId('editor-make-dirty'));
      fireEvent.click(screen.getByTestId('editor-make-clean'));
      fireEvent.click(screen.getByRole('link', { name: /back to test cases list/i }));

      expect(screen.getByTestId('list-page')).toBeInTheDocument();
    });

    it('forwards the editor dirty state to the host via onDirtyChange', () => {
      const onDirtyChange = vi.fn();
      renderInRouter({ onDirtyChange });
      fireEvent.click(screen.getByTestId('editor-make-dirty'));
      expect(onDirtyChange).toHaveBeenLastCalledWith(true);
      fireEvent.click(screen.getByTestId('editor-make-clean'));
      expect(onDirtyChange).toHaveBeenLastCalledWith(false);
    });

    function renderAt(entry: string) {
      const Page = () => {
        const { id } = useParams();
        const { search } = useLocation();
        return <><p data-testid="at">{id}{search}</p><TestCaseDetailPage key={id} testCaseId={id} /></>;
      };
      return render(
        <EvalSvcProvider config={TEST_CONFIG} queryClient={makeQueryClient()}>
          <MemoryRouter initialEntries={[entry]}>
            <Routes><Route path="/admin/eval/:id" element={<Page />} /></Routes>
          </MemoryRouter>
        </EvalSvcProvider>,
      );
    }

    it('opens the copy after a clone (eval-svc-ui-003-04)', () => {
      renderAt('/admin/eval/tc1?tab=editor');
      fireEvent.click(screen.getByText('Trigger clone'));
      expect(screen.getByTestId('at')).toHaveTextContent('tc2?tab=editor');
    });

    it('offers the copy, and keeps unsaved changes until they are given up (eval-svc-ui-003-04)', () => {
      renderAt('/admin/eval/tc1?tab=editor');
      fireEvent.click(screen.getByTestId('editor-make-dirty'));
      fireEvent.click(screen.getByText('Trigger clone'));
      expect(screen.getByTestId('at')).toHaveTextContent('tc1?tab=editor');
      fireEvent.click(screen.getByRole('link', { name: 'Open the copy' }));
      expect(screen.getByTestId('at')).toHaveTextContent('tc1?tab=editor');
      fireEvent.click(screen.getByTestId('discard-confirm'));
      expect(screen.getByTestId('at')).toHaveTextContent('tc2?tab=editor');
    });

    it('shows the editor, and no blank page, for ?tab=results without a run (eval-svc-ui-003-02)', () => {
      mockUseLatestRun.mockReturnValue({ data: null, isLoading: false, isFetching: false });
      renderAt('/admin/eval/tc1?tab=results');
      expect(screen.getByRole('tab', { name: /editor/i })).toHaveAttribute('aria-selected', 'true');
    });

    it('waits when "no run" is only what it remembers (eval-svc-ui-003-02)', () => {
      mockUseLatestRun.mockReturnValue({ data: null, isLoading: false, isFetching: true });
      renderAt('/admin/eval/tc1?tab=results');
      expect(screen.getByRole('tab', { name: /results/i })).toHaveAttribute('aria-selected', 'true');
    });

  });
});
