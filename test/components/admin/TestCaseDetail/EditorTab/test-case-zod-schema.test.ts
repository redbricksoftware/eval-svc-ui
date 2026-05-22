import { describe, it, expect } from 'vitest';
import { testCaseEditSchema, evalTypeRequiresJudge, evalTypeRequiresExpectedJson, evalTypeIsProgrammaticOnly } from '../../../../../src/components/admin/TestCaseDetail/EditorTab/test-case-zod-schema';
import { EvalTypeENUM } from '@kineticflux/shared-dto/dist/shared/enums/eval-type.enum';
import { EvalProviderENUM } from '@kineticflux/shared-dto/dist/shared/enums/eval-provider.enum';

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

describe('testCaseEditSchema — AGENT invariants', () => {
  it('AGENT rejects non-null expectedJson', () => {
    const result = testCaseEditSchema.safeParse({
      ...baseValid,
      evalType: EvalTypeENUM.AGENT,
      expectedJson: { key: 'value' },
      evalPrompt: 'Is the answer helpful?',
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((i) => i.path.join('.'));
      expect(paths).toContain('expectedJson');
    }
  });

  it('AGENT accepts null expectedJson', () => {
    const result = testCaseEditSchema.safeParse({
      ...baseValid,
      evalType: EvalTypeENUM.AGENT,
      expectedJson: null,
      evalPrompt: 'Is the output helpful?',
    });
    expect(result.success).toBe(true);
  });

  it('AGENT requires evalPrompt', () => {
    const result = testCaseEditSchema.safeParse({
      ...baseValid,
      evalType: EvalTypeENUM.AGENT,
      expectedJson: null,
      evalPrompt: null,
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((i) => i.path.join('.'));
      expect(paths).toContain('evalPrompt');
    }
  });

  it('AGENT rejects empty string evalPrompt', () => {
    const result = testCaseEditSchema.safeParse({
      ...baseValid,
      evalType: EvalTypeENUM.AGENT,
      expectedJson: null,
      evalPrompt: '   ',
    });
    expect(result.success).toBe(false);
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

describe('testCaseEditSchema — judge-required non-AGENT modes', () => {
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
    expect(evalTypeRequiresJudge(EvalTypeENUM.AGENT)).toBe(true);
  });

  it('returns false for programmatic modes', () => {
    expect(evalTypeRequiresJudge(EvalTypeENUM.JSON_EXACT)).toBe(false);
    expect(evalTypeRequiresJudge(EvalTypeENUM.JSON_SCHEMA_ONLY)).toBe(false);
    expect(evalTypeRequiresJudge(EvalTypeENUM.JSON_REQUIRED_EXACT)).toBe(false);
  });
});

describe('evalTypeRequiresExpectedJson', () => {
  it('returns false only for AGENT', () => {
    expect(evalTypeRequiresExpectedJson(EvalTypeENUM.AGENT)).toBe(false);
    expect(evalTypeRequiresExpectedJson(EvalTypeENUM.JSON_EXACT)).toBe(true);
    expect(evalTypeRequiresExpectedJson(EvalTypeENUM.JSON_REQUIRED_CLOSE)).toBe(true);
  });
});

describe('evalTypeIsProgrammaticOnly', () => {
  it('returns true for programmatic-only modes', () => {
    expect(evalTypeIsProgrammaticOnly(EvalTypeENUM.JSON_EXACT)).toBe(true);
    expect(evalTypeIsProgrammaticOnly(EvalTypeENUM.JSON_SCHEMA_ONLY)).toBe(true);
    expect(evalTypeIsProgrammaticOnly(EvalTypeENUM.JSON_REQUIRED_EXACT)).toBe(true);
  });

  it('returns false for judge and agent modes', () => {
    expect(evalTypeIsProgrammaticOnly(EvalTypeENUM.AGENT)).toBe(false);
    expect(evalTypeIsProgrammaticOnly(EvalTypeENUM.JSON_REQUIRED_CLOSE)).toBe(false);
  });
});
