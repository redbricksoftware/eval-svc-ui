import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import { LastResultBadge } from '../../../src/components/admin/TestCases/LastResultBadge';

// Mock the hook at the module level
vi.mock('../../../src/hooks/useLatestRunForTestCase', () => ({
  useLatestRunForTestCase: vi.fn(),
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

describe('LastResultBadge', () => {
  it('renders loading placeholder while fetching', () => {
    mockUseLatestRun.mockReturnValue({ data: undefined, isLoading: true });
    render(<LastResultBadge testCaseId="tc1" />);
    expect(screen.getByText('…')).toBeInTheDocument();
  });

  it('renders grey dash when no run exists', () => {
    mockUseLatestRun.mockReturnValue({ data: null, isLoading: false });
    render(<LastResultBadge testCaseId="tc1" />);
    expect(screen.getByLabelText('no runs')).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('renders green pill when all cells passed', () => {
    mockUseLatestRun.mockReturnValue({
      data: makeRun({ passedCells: 3, failedCells: 0, erroredCells: 0, totalCells: 3 }),
      isLoading: false,
    });
    const { container } = render(<LastResultBadge testCaseId="tc1" />);
    expect(screen.getByText('3/3')).toBeInTheDocument();
    const badge = container.querySelector('[aria-label]');
    expect(badge?.className).toContain('green');
  });

  it('renders red pill when some cells failed', () => {
    mockUseLatestRun.mockReturnValue({
      data: makeRun({ passedCells: 1, failedCells: 1, erroredCells: 0, totalCells: 2 }),
      isLoading: false,
    });
    const { container } = render(<LastResultBadge testCaseId="tc1" />);
    expect(screen.getByText('1/2')).toBeInTheDocument();
    const badge = container.querySelector('[aria-label]');
    expect(badge?.className).toContain('red');
  });

  it('renders red FAILED pill when run status is FAILED', () => {
    mockUseLatestRun.mockReturnValue({
      data: makeRun({ status: 'FAILED' }),
      isLoading: false,
    });
    render(<LastResultBadge testCaseId="tc1" />);
    expect(screen.getByLabelText('run failed')).toBeInTheDocument();
    expect(screen.getByText('FAILED')).toBeInTheDocument();
  });

  it('renders yellow running pill when run is RUNNING', () => {
    mockUseLatestRun.mockReturnValue({
      data: makeRun({ status: 'RUNNING' }),
      isLoading: false,
    });
    render(<LastResultBadge testCaseId="tc1" />);
    expect(screen.getByLabelText(/run running/i)).toBeInTheDocument();
    expect(screen.getByText('running…')).toBeInTheDocument();
  });

  it('renders yellow pending pill when run is PENDING', () => {
    mockUseLatestRun.mockReturnValue({
      data: makeRun({ status: 'PENDING' }),
      isLoading: false,
    });
    render(<LastResultBadge testCaseId="tc1" />);
    expect(screen.getByLabelText(/run pending/i)).toBeInTheDocument();
    expect(screen.getByText('pending…')).toBeInTheDocument();
  });
});
