import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { makeWrapper } from '../../test-utils';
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
  }: {
    testCaseId: string | undefined;
    mode: string;
    onSaveAndRun: (runId: string, tcId: string) => void;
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
});
