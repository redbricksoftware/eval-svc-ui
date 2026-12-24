import { describe, it, expect } from 'vitest';
import { buildMergedRows } from '../../../../../src/components/admin/TestCaseDetail/ResultsTab/runResultsView.helpers';
import { EvalProviderENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-provider.enum';
import { EvalRunCellStatusENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-run-cell-status.enum';
import type { RunCellDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/run-cell.dto';

function cell(overrides: Partial<RunCellDTO>): RunCellDTO {
  return {
    id: 'cell-x',
    runId: 'run-1',
    provider: EvalProviderENUM.OLLAMA,
    modelId: 'llama3.1:8b',
    status: EvalRunCellStatusENUM.PASSED,
    capturedOutput: null,
    capturedJson: null,
    judgeVerdict: null,
    diffSummary: null,
    tokensIn: 0,
    tokensOut: 0,
    latencyMs: 0,
    costUsd: null,
    errorCode: null,
    errorMessage: null,
    attempt: 0,
    createdAt: '2026-05-22T20:00:00Z',
    completedAt: '2026-05-22T20:00:05Z',
    ...overrides,
  };
}

describe('buildMergedRows', () => {
  it('returns all cells as-is when configuredModels is null (loading state)', () => {
    const cells = [cell({ id: 'c1', modelId: 'llama3.1:8b' })];
    const rows = buildMergedRows(null, cells);
    expect(rows).toHaveLength(1);
    expect(rows[0].kind).toBe('cell');
  });

  it('inserts a placeholder row for a configured model with no matching cell', () => {
    const configured = [
      { provider: EvalProviderENUM.OLLAMA, modelId: 'llama3.1:8b' },
      { provider: EvalProviderENUM.ANTHROPIC, modelId: 'claude-sonnet-4-6' },
    ];
    const cells = [
      cell({ id: 'c1', provider: EvalProviderENUM.OLLAMA, modelId: 'llama3.1:8b' }),
    ];
    const rows = buildMergedRows(configured, cells);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual({ kind: 'cell', cell: cells[0] });
    expect(rows[1]).toEqual({
      kind: 'placeholder',
      provider: EvalProviderENUM.ANTHROPIC,
      modelId: 'claude-sonnet-4-6',
    });
  });

  it('preserves declared model order from testCase.models', () => {
    const configured = [
      { provider: EvalProviderENUM.OLLAMA, modelId: 'gemma4:latest' },
      { provider: EvalProviderENUM.OLLAMA, modelId: 'llama3.1:8b' },
    ];
    const cells = [
      cell({ id: 'c1', modelId: 'llama3.1:8b' }),
      cell({ id: 'c2', modelId: 'gemma4:latest' }),
    ];
    const rows = buildMergedRows(configured, cells);
    expect(rows[0].kind === 'cell' && rows[0].cell.modelId).toBe('gemma4:latest');
    expect(rows[1].kind === 'cell' && rows[1].cell.modelId).toBe('llama3.1:8b');
  });

  it('appends orphan cells (in run, not in current config) AFTER configured rows', () => {
    const configured = [
      { provider: EvalProviderENUM.OLLAMA, modelId: 'llama3.1:8b' },
    ];
    const cells = [
      cell({ id: 'c-current', modelId: 'llama3.1:8b' }),
      cell({ id: 'c-orphan', modelId: 'gemma4:latest' }),
    ];
    const rows = buildMergedRows(configured, cells);
    expect(rows).toHaveLength(2);
    expect(rows[0].kind === 'cell' && rows[0].cell.id).toBe('c-current');
    expect(rows[1].kind === 'cell' && rows[1].cell.id).toBe('c-orphan');
  });

  it('handles the user-reported scenario: claude-sonnet added after a 2-model Ollama run', () => {
    // Operator's existing run had Ollama llama + gemma. They added Anthropic
    // claude-sonnet to the config. Until they hit Re-run all, the new model
    // should show as Not yet tested while the old cells still render.
    const configured = [
      { provider: EvalProviderENUM.OLLAMA, modelId: 'llama3.1:8b' },
      { provider: EvalProviderENUM.OLLAMA, modelId: 'gemma4:latest' },
      { provider: EvalProviderENUM.ANTHROPIC, modelId: 'claude-sonnet-4-6' },
    ];
    const cells = [
      cell({ id: 'c1', provider: EvalProviderENUM.OLLAMA, modelId: 'llama3.1:8b' }),
      cell({ id: 'c2', provider: EvalProviderENUM.OLLAMA, modelId: 'gemma4:latest' }),
    ];
    const rows = buildMergedRows(configured, cells);
    expect(rows).toHaveLength(3);
    expect(rows[0].kind).toBe('cell');
    expect(rows[1].kind).toBe('cell');
    expect(rows[2]).toEqual({
      kind: 'placeholder',
      provider: EvalProviderENUM.ANTHROPIC,
      modelId: 'claude-sonnet-4-6',
    });
  });
});
