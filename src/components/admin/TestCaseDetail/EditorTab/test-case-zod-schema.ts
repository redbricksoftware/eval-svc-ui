import { z } from 'zod';
import { EvalTypeENUM } from '@kineticflux/shared-dto/dist/shared/enums/eval-type.enum';
import { EvalProviderENUM } from '@kineticflux/shared-dto/dist/shared/enums/eval-provider.enum';

const modelSelection = z.object({
  provider: z.nativeEnum(EvalProviderENUM),
  modelId: z.string().min(1).max(200),
});

/** Eval types that use only programmatic comparison — no judge required. */
const PROGRAMMATIC_ONLY = new Set<EvalTypeENUM>([
  EvalTypeENUM.JSON_EXACT,
  EvalTypeENUM.JSON_SCHEMA_ONLY,
  EvalTypeENUM.JSON_REQUIRED_EXACT,
]);

/** Eval types that require a judge (evalPrompt is required). */
const REQUIRES_JUDGE = new Set<EvalTypeENUM>([
  EvalTypeENUM.JSON_REQUIRED_CLOSE,
  EvalTypeENUM.JSON_EXACT_SHAPE_CLOSE,
  EvalTypeENUM.AGENT,
]);

export const testCaseEditSchema = z
  .object({
    name: z.string().min(1, 'Name is required').max(200),
    description: z.string().max(2000).nullable().default(null),
    systemPrompt: z.string().min(1, 'System prompt is required').max(20000),
    userPrompt: z.string().min(1, 'User prompt is required').max(20000),
    inputData: z.string().max(50000).default(''),
    evalType: z.nativeEnum(EvalTypeENUM),
    expectedJson: z.unknown().nullable().default(null),
    evalPrompt: z.string().max(20000).nullable().default(null),
    models: z.array(modelSelection).min(1, 'At least one model is required'),
    tags: z.array(z.string()).default([]),
    enabled: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.evalType === EvalTypeENUM.AGENT) {
      // AGENT: expectedJson must be null/undefined
      if (data.expectedJson !== null && data.expectedJson !== undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['expectedJson'],
          message: 'Expected JSON must be empty for AGENT mode',
        });
      }
      // AGENT: evalPrompt required
      if (!data.evalPrompt || !data.evalPrompt.trim()) {
        ctx.addIssue({
          code: 'custom',
          path: ['evalPrompt'],
          message: 'Eval Prompt is required for AGENT mode',
        });
      }
      return;
    }

    // Non-AGENT: expectedJson required
    if (data.expectedJson === null || data.expectedJson === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['expectedJson'],
        message: 'Expected JSON is required for this eval type',
      });
    }

    // Judge-required non-AGENT modes: evalPrompt required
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

/** Eval types that should show the ExpectedJson field (all non-AGENT modes). */
export function evalTypeRequiresExpectedJson(evalType: EvalTypeENUM): boolean {
  return evalType !== EvalTypeENUM.AGENT;
}

/** Eval types that use only programmatic comparison (no judge). */
export function evalTypeIsProgrammaticOnly(evalType: EvalTypeENUM): boolean {
  return PROGRAMMATIC_ONLY.has(evalType);
}
