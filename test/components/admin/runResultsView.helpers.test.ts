import { describe, expect, it } from 'vitest';
import {
  EvalProviderENUM,
  EvalRunCellStatusENUM,
  EvalTypeENUM,
  type RunCellDTO,
} from '@redbricksoftware/eval-svc-sdk/types';
import {
  buildMergedRows,
  diffSummarySchema,
  judgeVerdictSchema,
  parseTestCaseSnapshot,
} from '../../../src/components/admin/TestCaseDetail/ResultsTab/runResultsView.helpers';

function makeCell(overrides: Partial<RunCellDTO> = {}): RunCellDTO {
  return {
    id: 'c-1',
    runId: 'r-1',
    provider: EvalProviderENUM.OPENAI,
    modelId: 'gpt-4o-mini',
    status: EvalRunCellStatusENUM.PASSED,
    latencyMs: 100,
    tokensIn: 10,
    tokensOut: 5,
    costUsd: 0.001,
    rawResponse: null,
    parsedJson: null,
    diffSummary: null,
    judgeVerdict: null,
    errorCode: null,
    errorMessage: null,
    attempt: 1,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  } as RunCellDTO;
}

describe('runResultsView.helpers', () => {
  it('parses valid, partial, malformed, and unknown-evalType snapshots safely', () => {
    expect(
      parseTestCaseSnapshot({
        expectedJson: { ok: true },
        evalType: EvalTypeENUM.RUBRIC,
        extraField: 123,
      }),
    ).toEqual({ expectedJson: { ok: true }, evalType: EvalTypeENUM.RUBRIC });

    expect(parseTestCaseSnapshot({ evalType: 'FUTURE_TYPE' })).toEqual({
      expectedJson: null,
      evalType: EvalTypeENUM.JSON_EXACT,
    });

    expect(parseTestCaseSnapshot('not-an-object')).toEqual({
      expectedJson: null,
      evalType: EvalTypeENUM.JSON_EXACT,
    });
    expect(parseTestCaseSnapshot(null)).toEqual({
      expectedJson: null,
      evalType: EvalTypeENUM.JSON_EXACT,
    });
  });

  it('validates diffSummarySchema and judgeVerdictSchema defaults', () => {
    expect(diffSummarySchema.parse({})).toEqual({
      missingKeys: [],
      extraKeys: [],
      diffPaths: [],
    });
    expect(diffSummarySchema.safeParse({ missingKeys: [123] }).success).toBe(false);

    expect(judgeVerdictSchema.parse({ equivalent: true })).toEqual({
      equivalent: true,
      reasoning: '',
    });
    expect(
      judgeVerdictSchema.parse({ equivalent: false, reasoning: 'timeout', unavailable: true }),
    ).toEqual({ equivalent: false, reasoning: 'timeout', unavailable: true });
    expect(judgeVerdictSchema.safeParse({}).success).toBe(false);
  });

  it('builds merged rows with configured order, placeholders, and trailing orphan cells', () => {
    const openaiCell = makeCell({ provider: EvalProviderENUM.OPENAI, modelId: 'gpt-4o-mini' });
    const orphanCell = makeCell({
      id: 'c-2',
      provider: EvalProviderENUM.GEMINI,
      modelId: 'gemini-2.0-flash',
    });

    const rows = buildMergedRows(
      [
        { provider: EvalProviderENUM.ANTHROPIC, modelId: 'claude-sonnet-4' },
        { provider: EvalProviderENUM.OPENAI, modelId: 'gpt-4o-mini' },
      ],
      [openaiCell, orphanCell],
    );

    expect(rows).toEqual([
      { kind: 'placeholder', provider: EvalProviderENUM.ANTHROPIC, modelId: 'claude-sonnet-4' },
      { kind: 'cell', cell: openaiCell },
      { kind: 'cell', cell: orphanCell },
    ]);

    expect(buildMergedRows(null, [orphanCell])).toEqual([{ kind: 'cell', cell: orphanCell }]);
  });
});
