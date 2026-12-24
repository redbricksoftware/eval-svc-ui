import { describe, it, expect } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import { LastResultBadge } from '../../../src/components/admin/TestCases/LastResultBadge';
import type { RunDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/run.dto';

// LastResultBadge is now presentational: the parent table resolves the latest
// run for every row in ONE batch request and passes each result down as props
// (the N+1 fix). These tests drive the badge directly via props.

function makeRun(overrides: Partial<RunDTO> = {}): RunDTO {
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
  } as RunDTO;
}

describe('LastResultBadge', () => {
  it('renders loading placeholder while fetching', () => {
    render(<LastResultBadge run={undefined} isLoading={true} />);
    expect(screen.getByText('…')).toBeInTheDocument();
  });

  it('renders grey dash when no run exists', () => {
    render(<LastResultBadge run={null} isLoading={false} />);
    expect(screen.getByLabelText('no runs')).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('renders green pill when all cells passed', () => {
    const { container } = render(
      <LastResultBadge
        run={makeRun({ passedCells: 3, failedCells: 0, erroredCells: 0, totalCells: 3 })}
        isLoading={false}
      />,
    );
    expect(screen.getByText('3/3')).toBeInTheDocument();
    const badge = container.querySelector('[aria-label]');
    expect(badge?.className).toContain('green');
  });

  it('renders red pill when some cells failed', () => {
    const { container } = render(
      <LastResultBadge
        run={makeRun({ passedCells: 1, failedCells: 1, erroredCells: 0, totalCells: 2 })}
        isLoading={false}
      />,
    );
    expect(screen.getByText('1/2')).toBeInTheDocument();
    const badge = container.querySelector('[aria-label]');
    expect(badge?.className).toContain('red');
  });

  it('renders red FAILED pill when run status is FAILED', () => {
    render(<LastResultBadge run={makeRun({ status: 'FAILED' })} isLoading={false} />);
    expect(screen.getByLabelText('run failed')).toBeInTheDocument();
    expect(screen.getByText('FAILED')).toBeInTheDocument();
  });

  it('renders yellow running pill when run is RUNNING', () => {
    render(<LastResultBadge run={makeRun({ status: 'RUNNING' })} isLoading={false} />);
    expect(screen.getByLabelText(/run running/i)).toBeInTheDocument();
    expect(screen.getByText('running…')).toBeInTheDocument();
  });

  it('renders yellow pending pill when run is PENDING', () => {
    render(<LastResultBadge run={makeRun({ status: 'PENDING' })} isLoading={false} />);
    expect(screen.getByLabelText(/run pending/i)).toBeInTheDocument();
    expect(screen.getByText('pending…')).toBeInTheDocument();
  });
});
