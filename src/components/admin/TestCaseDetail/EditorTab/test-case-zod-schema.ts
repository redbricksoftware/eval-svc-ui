import { z } from 'zod';
import { EvalTypeENUM } from '@kineticflux/shared-dto/enums/eval-type.enum';
import { EvalProviderENUM } from '@kineticflux/shared-dto/enums/eval-provider.enum';

const modelSelection = z.object({
  provider: z.enum(EvalProviderENUM),
  modelId: z.string().min(1).max(200),
});

/** Eval types that use only programmatic comparison — no judge required. */
const PROGRAMMATIC_ONLY = new Set<EvalTypeENUM>([
  EvalTypeENUM.JSON_EXACT,
  EvalTypeENUM.JSON_SCHEMA_ONLY,
  EvalTypeENUM.JSON_REQUIRED_EXACT,
]);

/**
 * Text eval types (H15) — output is free-form text judged by an LLM, not JSON.
 * These never show the Expected JSON editor. RUBRIC grades against the eval
 * prompt's requirements; TEXT_CLOSE grades against a gold expectedText (the
 * dedicated gold-text editor is a follow-up).
 */
const TEXT_EVAL_TYPES = new Set<EvalTypeENUM>([
  EvalTypeENUM.RUBRIC,
  EvalTypeENUM.TEXT_CLOSE,
]);

/** Eval types that require a judge (evalPrompt is required). */
const REQUIRES_JUDGE = new Set<EvalTypeENUM>([
  EvalTypeENUM.JSON_REQUIRED_CLOSE,
  EvalTypeENUM.JSON_EXACT_SHAPE_CLOSE,
  EvalTypeENUM.RUBRIC,
]);

export const testCaseEditSchema = z
  .object({
    name: z.string().min(1, 'Name is required').max(200),
    description: z.string().max(2000).nullable().default(null),
    systemPrompt: z.string().min(1, 'System prompt is required').max(20000),
    userPrompt: z.string().min(1, 'User prompt is required').max(20000),
    inputData: z.string().max(50000).default(''),
    evalType: z.enum(EvalTypeENUM),
    expectedJson: z.unknown().nullable().default(null),
    evalPrompt: z.string().max(20000).nullable().default(null),
    models: z.array(modelSelection).min(1, 'At least one model is required'),
    tags: z.array(z.string()).default([]),
    enabled: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    if (TEXT_EVAL_TYPES.has(data.evalType)) {
      // Text evals (RUBRIC, TEXT_CLOSE): expectedJson must be null/undefined.
      if (data.expectedJson !== null && data.expectedJson !== undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['expectedJson'],
          message: 'Expected JSON must be empty for text eval modes',
        });
      }
      // RUBRIC requires an eval prompt (the requirements checklist). TEXT_CLOSE
      // leaves evalPrompt optional (the gold expectedText is the reference; its
      // dedicated editor is a follow-up).
      if (
        REQUIRES_JUDGE.has(data.evalType) &&
        (!data.evalPrompt || !data.evalPrompt.trim())
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['evalPrompt'],
          message: 'Eval Prompt is required for this eval mode',
        });
      }
      return;
    }

    // JSON modes: expectedJson required
    if (data.expectedJson === null || data.expectedJson === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['expectedJson'],
        message: 'Expected JSON is required for this eval type',
      });
    }

    // Judge-required JSON modes: evalPrompt required
    if (REQUIRES_JUDGE.has(data.evalType) && (!data.evalPrompt || !data.evalPrompt.trim())) {
      ctx.addIssue({
        code: 'custom',
        path: ['evalPrompt'],
        message: 'Eval Prompt is required for this eval mode',
      });
    }
  });

export type TestCaseEditForm = z.infer<typeof testCaseEditSchema>;

/** Eval types that should show the EvalPrompt field (judge-required modes). */
export function evalTypeRequiresJudge(evalType: EvalTypeENUM): boolean {
  return REQUIRES_JUDGE.has(evalType);
}

/** Eval types that should show the ExpectedJson field (all JSON modes). */
export function evalTypeRequiresExpectedJson(evalType: EvalTypeENUM): boolean {
  return !TEXT_EVAL_TYPES.has(evalType);
}

/** Text eval types (H15) whose output is judged as free-form text, not JSON. */
export function evalTypeIsTextEval(evalType: EvalTypeENUM): boolean {
  return TEXT_EVAL_TYPES.has(evalType);
}

/** Eval types that use only programmatic comparison (no judge). */
export function evalTypeIsProgrammaticOnly(evalType: EvalTypeENUM): boolean {
  return PROGRAMMATIC_ONLY.has(evalType);
}
