import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { JudgeVerdictView } from '../../../../../src/components/admin/TestCaseDetail/ResultsTab/JudgeVerdictView';
import { judgeVerdictSchema } from '../../../../../src/components/admin/TestCaseDetail/ResultsTab/runResultsView.helpers';

describe('JudgeVerdictView', () => {
  it('renders equivalent verdict with green indicator', () => {
    render(
      <JudgeVerdictView
        verdict={{ equivalent: true, reasoning: 'The values match closely.' }}
      />,
    );
    expect(screen.getByText(/Equivalent/i)).toBeTruthy();
    expect(screen.getByText('The values match closely.')).toBeTruthy();
  });

  it('renders not-equivalent verdict with red indicator', () => {
    render(
      <JudgeVerdictView
        verdict={{ equivalent: false, reasoning: 'Missing amount field.' }}
      />,
    );
    expect(screen.getByText(/Not Equivalent/i)).toBeTruthy();
    expect(screen.getByText('Missing amount field.')).toBeTruthy();
  });

  it('shows judge model in footer', () => {
    render(
      <JudgeVerdictView
        verdict={{ equivalent: true, reasoning: 'Looks good.' }}
        judgeModel="claude-3-5-sonnet"
      />,
    );
    expect(screen.getByText(/claude-3-5-sonnet/)).toBeTruthy();
  });

  it('shows "default" when judgeModel is not provided', () => {
    render(
      <JudgeVerdictView
        verdict={{ equivalent: true, reasoning: 'OK.' }}
      />,
    );
    expect(screen.getByText(/default/i)).toBeTruthy();
  });

  it('renders null verdict placeholder when verdict is null', () => {
    render(<JudgeVerdictView verdict={null} />);
    expect(screen.getByText(/Judge has not run yet/i)).toBeTruthy();
  });

  it('renders JUDGE_UNAVAILABLE message when errorCode is set', () => {
    render(<JudgeVerdictView verdict={null} errorCode="JUDGE_UNAVAILABLE" />);
    expect(screen.getByText(/Judge unavailable/i)).toBeTruthy();
  });

  it('does not call an answer "Not Equivalent" that the judge never saw (eval-svc-ui-002-03)', () => {
    const verdict = judgeVerdictSchema.parse({ equivalent: false, unavailable: true, reasoning: 'JUDGE_UNAVAILABLE (timeout)' });
    render(<JudgeVerdictView verdict={verdict} />);
    expect(screen.getByText(/Judge unavailable/i)).toBeInTheDocument();
    expect(screen.queryByText(/Not Equivalent/i)).toBeNull();
  });
});
