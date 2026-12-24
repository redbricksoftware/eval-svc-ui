import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { makeWrapper } from '../../../../test-utils';
import { ModelResultRow } from '../../../../../src/components/admin/TestCaseDetail/ResultsTab/ModelResultRow';
import { EvalRunCellStatusENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-run-cell-status.enum';
import { EvalProviderENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-provider.enum';
import { EvalTypeENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-type.enum';
import type { RunCellDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/run-cell.dto';

function makeCell(overrides: Partial<RunCellDTO> = {}): RunCellDTO {
  return {
    id: 'cell-1',
    runId: 'run-1',
    provider: EvalProviderENUM.ANTHROPIC,
    modelId: 'claude-3-5-sonnet',
    status: EvalRunCellStatusENUM.PASSED,
    capturedOutput: '{"customer":"Acme"}',
    capturedJson: { customer: 'Acme' },
    judgeVerdict: null,
    diffSummary: null,
    tokensIn: 100,
    tokensOut: 50,
    latencyMs: 1200,
    costUsd: 0.0024,
    errorCode: null,
    errorMessage: null,
    attempt: 0,
    createdAt: '2026-05-22T12:00:00Z',
    completedAt: '2026-05-22T12:00:02Z',
    ...overrides,
  };
}

const expectedJson = { customer: 'Acme' };

describe('ModelResultRow', () => {
  it('renders model provider and id in collapsed header', () => {
    render(
      <ModelResultRow
        cell={makeCell()}
        expectedJson={expectedJson}
        evalType={EvalTypeENUM.JSON_EXACT}
        onRerun={vi.fn()}
      />,
      { wrapper: makeWrapper() },
    );
    expect(screen.getByText('claude-3-5-sonnet')).toBeTruthy();
    expect(screen.getByText('Anthropic')).toBeTruthy();
  });

  it('renders PASSED status pill', () => {
    render(
      <ModelResultRow
        cell={makeCell({ status: EvalRunCellStatusENUM.PASSED })}
        expectedJson={expectedJson}
        evalType={EvalTypeENUM.JSON_EXACT}
        onRerun={vi.fn()}
      />,
      { wrapper: makeWrapper() },
    );
    expect(screen.getByText('Passed')).toBeTruthy();
  });

  it('renders a translatable Unknown pill and warns for an unrecognized status', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <ModelResultRow
        cell={makeCell({ status: 'SOME_FUTURE_STATUS' as EvalRunCellStatusENUM })}
        expectedJson={expectedJson}
        evalType={EvalTypeENUM.JSON_EXACT}
        onRerun={vi.fn()}
      />,
      { wrapper: makeWrapper() },
    );
    // Raw enum key is NOT leaked; a friendly Unknown label is shown.
    expect(screen.getByText('Unknown')).toBeTruthy();
    expect(screen.queryByText('SOME_FUTURE_STATUS')).toBeNull();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('Unknown run-cell status: SOME_FUTURE_STATUS'),
    );
    warn.mockRestore();
  });

  it('renders RUNNING status pill with animation indicator', () => {
    render(
      <ModelResultRow
        cell={makeCell({ status: EvalRunCellStatusENUM.RUNNING })}
        expectedJson={expectedJson}
        evalType={EvalTypeENUM.JSON_EXACT}
        onRerun={vi.fn()}
      />,
      { wrapper: makeWrapper() },
    );
    expect(screen.getByText('Running')).toBeTruthy();
  });

  it('renders ERRORED status pill', () => {
    render(
      <ModelResultRow
        cell={makeCell({ status: EvalRunCellStatusENUM.ERRORED, errorCode: 'PROVIDER_TIMEOUT', errorMessage: 'Request timed out' })}
        expectedJson={expectedJson}
        evalType={EvalTypeENUM.JSON_EXACT}
        onRerun={vi.fn()}
      />,
      { wrapper: makeWrapper() },
    );
    expect(screen.getByText('Error')).toBeTruthy();
  });

  it('expands to show error details on click', () => {
    const cell = makeCell({
      status: EvalRunCellStatusENUM.ERRORED,
      errorCode: 'PROVIDER_TIMEOUT',
      errorMessage: 'Request timed out',
    });
    render(
      <ModelResultRow
        cell={cell}
        expectedJson={expectedJson}
        evalType={EvalTypeENUM.JSON_EXACT}
        onRerun={vi.fn()}
      />,
      { wrapper: makeWrapper() },
    );
    // Click the expand toggle (aria-expanded button)
    const expandBtn = document.querySelector('[aria-expanded]') as HTMLElement;
    fireEvent.click(expandBtn);
    expect(screen.getByText('PROVIDER_TIMEOUT')).toBeTruthy();
    expect(screen.getByText('Request timed out')).toBeTruthy();
  });

  it('expands to show judge verdict when judgeVerdict is present', () => {
    const cell = makeCell({
      status: EvalRunCellStatusENUM.PASSED,
      judgeVerdict: { equivalent: true, reasoning: 'Values match closely.' },
    });
    render(
      <ModelResultRow
        cell={cell}
        expectedJson={expectedJson}
        evalType={EvalTypeENUM.JSON_EXACT}
        onRerun={vi.fn()}
      />,
      { wrapper: makeWrapper() },
    );
    const expandBtn = document.querySelector('[aria-expanded]') as HTMLElement;
    fireEvent.click(expandBtn);
    expect(screen.getByText('Values match closely.')).toBeTruthy();
  });

  it('expands to show ProgrammaticDiffView when diffSummary is present', () => {
    const cell = makeCell({
      status: EvalRunCellStatusENUM.FAILED,
      diffSummary: { missingKeys: ['amount'], extraKeys: [], diffPaths: [] },
    });
    render(
      <ModelResultRow
        cell={cell}
        expectedJson={expectedJson}
        evalType={EvalTypeENUM.JSON_EXACT}
        onRerun={vi.fn()}
      />,
      { wrapper: makeWrapper() },
    );
    const expandBtn = document.querySelector('[aria-expanded]') as HTMLElement;
    fireEvent.click(expandBtn);
    expect(screen.getByText(/Missing keys/i)).toBeTruthy();
  });

  it('does NOT render a diff panel when diffSummary is malformed (zod boundary)', () => {
    // `missingKeys: 'x'` is a string, not an array — the cell-boundary zod parse
    // must reject it and skip the diff panel rather than crash on `.join()`.
    const cell = makeCell({
      status: EvalRunCellStatusENUM.FAILED,
      diffSummary: { missingKeys: 'x' } as unknown as RunCellDTO['diffSummary'],
      errorCode: 'SOME_FAILURE',
    });
    render(
      <ModelResultRow
        cell={cell}
        expectedJson={expectedJson}
        evalType={EvalTypeENUM.JSON_EXACT}
        onRerun={vi.fn()}
      />,
      { wrapper: makeWrapper() },
    );
    const expandBtn = document.querySelector('[aria-expanded]') as HTMLElement;
    fireEvent.click(expandBtn);
    // No diff panel — the "Missing keys" summary line must be absent. Instead the
    // FAILED-with-no-diff fallback (FailureDetailsView) surfaces the error code.
    expect(screen.queryByText(/Missing keys/i)).toBeNull();
    expect(screen.getByText('SOME_FAILURE')).toBeTruthy();
  });

  it('calls onRerun when rerun button is clicked', () => {
    const onRerun = vi.fn();
    render(
      <ModelResultRow
        cell={makeCell()}
        expectedJson={expectedJson}
        evalType={EvalTypeENUM.JSON_EXACT}
        onRerun={onRerun}
      />,
      { wrapper: makeWrapper() },
    );
    // The rerun button has a specific aria-label including the model name
    const rerunBtn = screen.getByRole('button', { name: /↻ Re-run Anthropic\/claude-3-5-sonnet/i });
    fireEvent.click(rerunBtn);
    expect(onRerun).toHaveBeenCalledTimes(1);
  });

  it('disables rerun button when status is RUNNING', () => {
    render(
      <ModelResultRow
        cell={makeCell({ status: EvalRunCellStatusENUM.RUNNING })}
        expectedJson={expectedJson}
        evalType={EvalTypeENUM.JSON_EXACT}
        onRerun={vi.fn()}
      />,
      { wrapper: makeWrapper() },
    );
    expect(screen.getByRole('button', { name: /↻ Re-run Anthropic\/claude-3-5-sonnet/i })).toBeDisabled();
  });

  it('renders cost display', () => {
    render(
      <ModelResultRow
        cell={makeCell({ costUsd: 0.0042 })}
        expectedJson={expectedJson}
        evalType={EvalTypeENUM.JSON_EXACT}
        onRerun={vi.fn()}
      />,
      { wrapper: makeWrapper() },
    );
    expect(screen.getByText('$0.0042')).toBeTruthy();
  });

  it('renders — for null cost', () => {
    render(
      <ModelResultRow
        cell={makeCell({ costUsd: null })}
        expectedJson={expectedJson}
        evalType={EvalTypeENUM.JSON_EXACT}
        onRerun={vi.fn()}
      />,
      { wrapper: makeWrapper() },
    );
    expect(screen.getByLabelText(/cost: —/i)).toBeTruthy();
  });

  it('RUBRIC mode: renders JudgeVerdictView even when judgeVerdict is null', () => {
    const cell = makeCell({
      status: EvalRunCellStatusENUM.PASSED,
      judgeVerdict: null,
      capturedOutput: 'some output',
    });
    render(
      <ModelResultRow
        cell={cell}
        expectedJson={null}
        evalType={EvalTypeENUM.RUBRIC}
        onRerun={vi.fn()}
      />,
      { wrapper: makeWrapper() },
    );
    const expandBtn = document.querySelector('[aria-expanded]') as HTMLElement;
    fireEvent.click(expandBtn);
    // JudgeVerdictView renders even with null verdict — raw pre block must NOT appear
    expect(screen.queryByText('some output')).toBeNull();
  });

  it('TEXT_CLOSE mode: renders JudgeVerdictView (text eval, no programmatic diff)', () => {
    const cell = makeCell({
      status: EvalRunCellStatusENUM.PASSED,
      judgeVerdict: { equivalent: true, reasoning: 'Close enough to the reference.' },
    });
    render(
      <ModelResultRow
        cell={cell}
        expectedJson={null}
        evalType={EvalTypeENUM.TEXT_CLOSE}
        onRerun={vi.fn()}
      />,
      { wrapper: makeWrapper() },
    );
    const expandBtn = document.querySelector('[aria-expanded]') as HTMLElement;
    fireEvent.click(expandBtn);
    expect(screen.getByText('Close enough to the reference.')).toBeTruthy();
  });

  it('RUBRIC mode: renders JudgeVerdictView reasoning when verdict is present', () => {
    const cell = makeCell({
      status: EvalRunCellStatusENUM.PASSED,
      judgeVerdict: { equivalent: true, reasoning: 'Agent output looks correct.' },
    });
    render(
      <ModelResultRow
        cell={cell}
        expectedJson={null}
        evalType={EvalTypeENUM.RUBRIC}
        onRerun={vi.fn()}
      />,
      { wrapper: makeWrapper() },
    );
    const expandBtn = document.querySelector('[aria-expanded]') as HTMLElement;
    fireEvent.click(expandBtn);
    expect(screen.getByText('Agent output looks correct.')).toBeTruthy();
  });
});
