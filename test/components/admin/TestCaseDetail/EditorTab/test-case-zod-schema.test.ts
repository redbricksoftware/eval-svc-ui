import { describe, it, expect } from 'vitest';
import { testCaseEditSchema, evalTypeRequiresJudge, evalTypeShowsEvalPrompt, evalTypeRequiresExpectedJson, evalTypeRequiresExpectedText, evalTypeIsProgrammaticOnly } from '../../../../../src/components/admin/TestCaseDetail/EditorTab/test-case-zod-schema';
import { EvalTypeENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-type.enum';
import { EvalProviderENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-provider.enum';

const validModel = { provider: EvalProviderENUM.ANTHROPIC, modelId: 'claude-3-5-sonnet' };

const baseValid = {
  name: 'test-case-1',
  description: null,
  systemPrompt: 'You are an assistant.',
  userPrompt: 'Extract data.',
  inputData: '',
  evalType: EvalTypeENUM.JSON_REQUIRED_CLOSE,
  expectedJson: { customer: 'Acme' },
  evalPrompt: 'Compare values loosely.',
  models: [validModel],
  tags: [],
  enabled: true,
};

describe('testCaseEditSchema — RUBRIC invariants (was AGENT)', () => {
  it('RUBRIC lets a hidden expectedJson be, the save drops it (eval-svc-ui-001-07)', () => {
    const result = testCaseEditSchema.safeParse({
      ...baseValid,
      evalType: EvalTypeENUM.RUBRIC,
      expectedJson: { key: 'value' },
      evalPrompt: 'Is the answer helpful?',
    });
    expect(result.success).toBe(true);
  });

  it('RUBRIC accepts null expectedJson', () => {
    const result = testCaseEditSchema.safeParse({
      ...baseValid,
      evalType: EvalTypeENUM.RUBRIC,
      expectedJson: null,
      evalPrompt: 'Is the output helpful?',
    });
    expect(result.success).toBe(true);
  });

  it('RUBRIC requires evalPrompt', () => {
    const result = testCaseEditSchema.safeParse({
      ...baseValid,
      evalType: EvalTypeENUM.RUBRIC,
      expectedJson: null,
      evalPrompt: null,
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((i) => i.path.join('.'));
      expect(paths).toContain('evalPrompt');
    }
  });

  it('RUBRIC rejects empty string evalPrompt', () => {
    const result = testCaseEditSchema.safeParse({
      ...baseValid,
      evalType: EvalTypeENUM.RUBRIC,
      expectedJson: null,
      evalPrompt: '   ',
    });
    expect(result.success).toBe(false);
  });
});

describe('testCaseEditSchema — TEXT_CLOSE invariants (H15)', () => {
  it('TEXT_CLOSE lets a hidden expectedJson be, the save drops it (eval-svc-ui-001-07)', () => {
    const result = testCaseEditSchema.safeParse({
      ...baseValid,
      evalType: EvalTypeENUM.TEXT_CLOSE,
      expectedJson: { key: 'value' },
      expectedText: 'Smith, Jane',
      evalPrompt: null,
    });
    expect(result.success).toBe(true);
  });

  it('TEXT_CLOSE accepts null expectedJson + a gold expectedText, with optional (null) evalPrompt', () => {
    // evalPrompt is optional for TEXT_CLOSE (the gold expectedText is the
    // reference). expectedText is the required gold answer.
    const result = testCaseEditSchema.safeParse({
      ...baseValid,
      evalType: EvalTypeENUM.TEXT_CLOSE,
      expectedJson: null,
      expectedText: 'Smith, Jane',
      evalPrompt: null,
    });
    expect(result.success).toBe(true);
  });

  it('TEXT_CLOSE requires expectedText (null is rejected)', () => {
    const result = testCaseEditSchema.safeParse({
      ...baseValid,
      evalType: EvalTypeENUM.TEXT_CLOSE,
      expectedJson: null,
      expectedText: null,
      evalPrompt: null,
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((i) => i.path.join('.'));
      expect(paths).toContain('expectedText');
    }
  });

  it('TEXT_CLOSE rejects a whitespace-only expectedText', () => {
    const result = testCaseEditSchema.safeParse({
      ...baseValid,
      evalType: EvalTypeENUM.TEXT_CLOSE,
      expectedJson: null,
      expectedText: '   ',
      evalPrompt: null,
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((i) => i.path.join('.'));
      expect(paths).toContain('expectedText');
    }
  });

  it('RUBRIC does NOT require expectedText (gold-less)', () => {
    // RUBRIC grades against the eval prompt, not a gold reference. Omitting
    // expectedText must not block a RUBRIC test case.
    const result = testCaseEditSchema.safeParse({
      ...baseValid,
      evalType: EvalTypeENUM.RUBRIC,
      expectedJson: null,
      expectedText: null,
      evalPrompt: 'Is the answer helpful?',
    });
    expect(result.success).toBe(true);
  });
});

describe('testCaseEditSchema — programmatic-only modes', () => {
  const programmaticModes = [
    EvalTypeENUM.JSON_EXACT,
    EvalTypeENUM.JSON_SCHEMA_ONLY,
    EvalTypeENUM.JSON_REQUIRED_EXACT,
  ];

  programmaticModes.forEach((evalType) => {
    it(`${evalType} requires expectedJson`, () => {
      const result = testCaseEditSchema.safeParse({
        ...baseValid,
        evalType,
        expectedJson: null,
        evalPrompt: null,
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const paths = result.error.issues.map((i) => i.path.join('.'));
        expect(paths).toContain('expectedJson');
      }
    });

    it(`${evalType} accepts null evalPrompt`, () => {
      const result = testCaseEditSchema.safeParse({
        ...baseValid,
        evalType,
        expectedJson: { key: 'value' },
        evalPrompt: null,
      });
      expect(result.success).toBe(true);
    });
  });
});

describe('testCaseEditSchema — judge-required JSON modes', () => {
  const judgeModes = [
    EvalTypeENUM.JSON_REQUIRED_CLOSE,
    EvalTypeENUM.JSON_EXACT_SHAPE_CLOSE,
  ];

  judgeModes.forEach((evalType) => {
    it(`${evalType} requires both expectedJson and evalPrompt`, () => {
      // Missing evalPrompt
      const r1 = testCaseEditSchema.safeParse({
        ...baseValid,
        evalType,
        expectedJson: { key: 'val' },
        evalPrompt: null,
      });
      expect(r1.success).toBe(false);

      // Both present — should pass
      const r2 = testCaseEditSchema.safeParse({
        ...baseValid,
        evalType,
        expectedJson: { key: 'val' },
        evalPrompt: 'Compare these values.',
      });
      expect(r2.success).toBe(true);
    });
  });
});

describe('testCaseEditSchema — models validation', () => {
  it('rejects empty models array', () => {
    const result = testCaseEditSchema.safeParse({
      ...baseValid,
      models: [],
    });
    expect(result.success).toBe(false);
  });

  it('accepts array with one model', () => {
    const result = testCaseEditSchema.safeParse({
      ...baseValid,
      models: [validModel],
    });
    expect(result.success).toBe(true);
  });
});

describe('testCaseEditSchema — required field validation', () => {
  it('rejects empty name', () => {
    const result = testCaseEditSchema.safeParse({ ...baseValid, name: '' });
    expect(result.success).toBe(false);
  });

  it('rejects empty systemPrompt', () => {
    const result = testCaseEditSchema.safeParse({ ...baseValid, systemPrompt: '' });
    expect(result.success).toBe(false);
  });

  it('rejects empty userPrompt', () => {
    const result = testCaseEditSchema.safeParse({ ...baseValid, userPrompt: '' });
    expect(result.success).toBe(false);
  });
});

describe('evalTypeRequiresJudge', () => {
  it('returns true for judge modes', () => {
    expect(evalTypeRequiresJudge(EvalTypeENUM.JSON_REQUIRED_CLOSE)).toBe(true);
    expect(evalTypeRequiresJudge(EvalTypeENUM.JSON_EXACT_SHAPE_CLOSE)).toBe(true);
    expect(evalTypeRequiresJudge(EvalTypeENUM.RUBRIC)).toBe(true);
  });

  it('returns false for TEXT_CLOSE (evalPrompt optional)', () => {
    expect(evalTypeRequiresJudge(EvalTypeENUM.TEXT_CLOSE)).toBe(false);
  });

  it('returns false for programmatic modes', () => {
    expect(evalTypeRequiresJudge(EvalTypeENUM.JSON_EXACT)).toBe(false);
    expect(evalTypeRequiresJudge(EvalTypeENUM.JSON_SCHEMA_ONLY)).toBe(false);
    expect(evalTypeRequiresJudge(EvalTypeENUM.JSON_REQUIRED_EXACT)).toBe(false);
  });
});

describe('evalTypeRequiresExpectedJson', () => {
  it('returns false for the text eval types (RUBRIC, TEXT_CLOSE)', () => {
    expect(evalTypeRequiresExpectedJson(EvalTypeENUM.RUBRIC)).toBe(false);
    expect(evalTypeRequiresExpectedJson(EvalTypeENUM.TEXT_CLOSE)).toBe(false);
    expect(evalTypeRequiresExpectedJson(EvalTypeENUM.JSON_EXACT)).toBe(true);
    expect(evalTypeRequiresExpectedJson(EvalTypeENUM.JSON_REQUIRED_CLOSE)).toBe(true);
  });
});

describe('evalTypeShowsEvalPrompt', () => {
  it('returns true for judge modes AND TEXT_CLOSE (optional there)', () => {
    expect(evalTypeShowsEvalPrompt(EvalTypeENUM.JSON_REQUIRED_CLOSE)).toBe(true);
    expect(evalTypeShowsEvalPrompt(EvalTypeENUM.JSON_EXACT_SHAPE_CLOSE)).toBe(true);
    expect(evalTypeShowsEvalPrompt(EvalTypeENUM.RUBRIC)).toBe(true);
    expect(evalTypeShowsEvalPrompt(EvalTypeENUM.TEXT_CLOSE)).toBe(true);
  });

  it('returns false for programmatic-only modes', () => {
    expect(evalTypeShowsEvalPrompt(EvalTypeENUM.JSON_EXACT)).toBe(false);
    expect(evalTypeShowsEvalPrompt(EvalTypeENUM.JSON_SCHEMA_ONLY)).toBe(false);
    expect(evalTypeShowsEvalPrompt(EvalTypeENUM.JSON_REQUIRED_EXACT)).toBe(false);
  });

  it('is broader than evalTypeRequiresJudge only by TEXT_CLOSE', () => {
    // TEXT_CLOSE shows the field but does NOT require it.
    expect(evalTypeShowsEvalPrompt(EvalTypeENUM.TEXT_CLOSE)).toBe(true);
    expect(evalTypeRequiresJudge(EvalTypeENUM.TEXT_CLOSE)).toBe(false);
  });
});

describe('evalTypeRequiresExpectedText', () => {
  it('returns true only for TEXT_CLOSE', () => {
    expect(evalTypeRequiresExpectedText(EvalTypeENUM.TEXT_CLOSE)).toBe(true);
  });

  it('returns false for RUBRIC and all JSON modes', () => {
    expect(evalTypeRequiresExpectedText(EvalTypeENUM.RUBRIC)).toBe(false);
    expect(evalTypeRequiresExpectedText(EvalTypeENUM.JSON_EXACT)).toBe(false);
    expect(evalTypeRequiresExpectedText(EvalTypeENUM.JSON_REQUIRED_CLOSE)).toBe(false);
  });
});

describe('evalTypeIsProgrammaticOnly', () => {
  it('returns true for programmatic-only modes', () => {
    expect(evalTypeIsProgrammaticOnly(EvalTypeENUM.JSON_EXACT)).toBe(true);
    expect(evalTypeIsProgrammaticOnly(EvalTypeENUM.JSON_SCHEMA_ONLY)).toBe(true);
    expect(evalTypeIsProgrammaticOnly(EvalTypeENUM.JSON_REQUIRED_EXACT)).toBe(true);
  });

  it('returns false for judge and text eval modes', () => {
    expect(evalTypeIsProgrammaticOnly(EvalTypeENUM.RUBRIC)).toBe(false);
    expect(evalTypeIsProgrammaticOnly(EvalTypeENUM.TEXT_CLOSE)).toBe(false);
    expect(evalTypeIsProgrammaticOnly(EvalTypeENUM.JSON_REQUIRED_CLOSE)).toBe(false);
  });

  it('measures a long text only where it is shown: nobody can see the error of a hidden field (eval-svc-ui-928-03)', () => {
    const errorsOf = (evalType: EvalTypeENUM) =>
      testCaseEditSchema.safeParse({ ...baseValid, evalType, expectedText: 'x'.repeat(50_001), evalPrompt: 'x'.repeat(20_001) }).error?.issues.map(({ path, message }) => [path.join('.'), message !== '']) ?? [];
    expect(errorsOf(EvalTypeENUM.JSON_EXACT)).toEqual([]);
    expect(errorsOf(EvalTypeENUM.RUBRIC)).toEqual([['evalPrompt', true]]);
    expect(errorsOf(EvalTypeENUM.TEXT_CLOSE)).toEqual([['expectedText', true], ['evalPrompt', true]]);
  });
});
