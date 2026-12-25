import { z } from 'zod';
import {
  EvalOutputEnforcementENUM,
  EvalOutputFormatENUM,
  EvalProviderENUM,
  EvalTypeENUM,
} from '@redbricksoftware/eval-svc-sdk/types';

const modelSelection = z.object({
  provider: z.enum(EvalProviderENUM),
  modelId: z.string().min(1).max(200),
});

const attachmentRefSchema = z.object({
  id: z.string().uuid(),
  sha256: z.string().min(1),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  filename: z.string().max(255).optional(),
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

/** What was typed as expected JSON and is none. It is the value of the field, so no save can take it for JSON. */
export class InvalidJson {
  constructor(readonly text: string) {}
}

const MAX_EXPECTED_TEXT = 50000;
const MAX_EVAL_PROMPT = 20000;

const testCaseEditObject = z.object({
  name: z.string().min(1, 'validation.nameRequired').max(200),
  description: z.string().max(2000, 'validation.descriptionTooLong').nullable().default(null),
  systemPrompt: z.string().min(1, 'validation.systemPromptRequired').max(20000),
  userPrompt: z.string().min(1, 'validation.userPromptRequired').max(20000),
  inputData: z.string().max(50000, 'validation.inputDataTooLong').default(''),
  evalType: z.enum(EvalTypeENUM),
  outputFormat: z.enum(EvalOutputFormatENUM).nullable().default(null),
  outputSchema: z.unknown().nullable().default(null),
  outputSample: z.string().max(50000).nullable().default(null),
  outputEnforcement: z.enum(EvalOutputEnforcementENUM).default(EvalOutputEnforcementENUM.NONE),
  judgeModelProvider: z.enum(EvalProviderENUM).nullable().default(null),
  judgeModelId: z.string().max(200).nullable().default(null),
  scheduleEnabled: z.boolean().default(false),
  scheduleCron: z.string().max(100).nullable().default(null),
  webhookEnabled: z.boolean().default(false),
  expectedJson: z.unknown().nullable().default(null),
  // Gold reference for TEXT_CLOSE (H15). Required for TEXT_CLOSE, ignored (and
  // dropped from the DTO) for every other eval type.
  expectedText: z.string().nullable().default(null),
  evalPrompt: z.string().nullable().default(null),
  models: z.array(modelSelection).min(1, 'validation.modelsRequired'),
  tags: z.array(z.string()).default([]),
  attachments: z.array(attachmentRefSchema).max(5, 'validation.attachmentsTooMany').default([]),
  enabled: z.boolean().default(true),
});

/**
 * Every field name the form actually renders, derived from the schema so it
 * cannot drift. A server-reported field error naming anything outside this set
 * has no rendered FieldError to land on, so the editor routes it to the global
 * banner instead of setError()-ing it into a path nobody displays.
 */
export const TEST_CASE_FORM_FIELD_NAMES: ReadonlySet<string> = new Set(
  Object.keys(testCaseEditObject.shape),
);

export const testCaseEditSchema = testCaseEditObject
  .superRefine((data, ctx) => {
    // Only for a field that the type shows. The save leaves the text of a hidden one out, and nobody
    // could see the error, or do anything about it (eval-svc-ui-928-03).
    const checkLength = (field: 'expectedText' | 'evalPrompt', maximum: number) => {
      const input = data[field];
      if (input && input.length > maximum) ctx.addIssue({ code: 'too_big', origin: 'string', maximum, inclusive: true, path: [field], input });
    };
    if (data.evalType === EvalTypeENUM.TEXT_CLOSE) checkLength('expectedText', MAX_EXPECTED_TEXT);
    if (evalTypeShowsEvalPrompt(data.evalType)) checkLength('evalPrompt', MAX_EVAL_PROMPT);

    // Output contract validation applies to both JSON and text eval types.
    const effectiveFormat =
      data.outputFormat ??
      (TEXT_EVAL_TYPES.has(data.evalType)
        ? EvalOutputFormatENUM.TEXT
        : EvalOutputFormatENUM.JSON);

    if (data.outputSchema instanceof InvalidJson) {
      ctx.addIssue({
        code: 'custom',
        path: ['outputSchema'],
        message: 'validation.invalidJson',
      });
    } else if (
      data.outputSchema !== null &&
      data.outputSchema !== undefined &&
      (typeof data.outputSchema !== 'object' || Array.isArray(data.outputSchema))
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['outputSchema'],
        message: 'validation.outputSchemaObject',
      });
    }

    if (data.outputEnforcement === EvalOutputEnforcementENUM.NATIVE) {
      if (
        effectiveFormat !== EvalOutputFormatENUM.JSON ||
        data.outputSchema === null ||
        data.outputSchema === undefined ||
        data.outputSchema instanceof InvalidJson
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['outputSchema'],
          message: 'validation.outputSchemaRequiredForNative',
        });
      }
    }

    const hasJudgeProvider =
      data.judgeModelProvider !== null && data.judgeModelProvider !== undefined;
    const hasJudgeModel = Boolean(
      data.judgeModelId && data.judgeModelId.trim().length > 0,
    );
    if (hasJudgeProvider && !hasJudgeModel) {
      ctx.addIssue({
        code: 'custom',
        path: ['judgeModelId'],
        message: 'validation.judgeModelRequired',
      });
    } else if (!hasJudgeProvider && hasJudgeModel) {
      ctx.addIssue({
        code: 'custom',
        path: ['judgeModelProvider'],
        message: 'validation.judgeProviderRequired',
      });
    }

    const trimmedCron = data.scheduleCron?.trim() ?? '';
    if (data.scheduleEnabled && !trimmedCron) {
      ctx.addIssue({
        code: 'custom',
        path: ['scheduleCron'],
        message: 'validation.scheduleCronRequired',
      });
    } else if (trimmedCron && trimmedCron.split(/\s+/).length !== 5) {
      ctx.addIssue({
        code: 'custom',
        path: ['scheduleCron'],
        message: 'validation.scheduleCronInvalid',
      });
    }

    if (TEXT_EVAL_TYPES.has(data.evalType)) {
      // Text evals (RUBRIC, TEXT_CLOSE) have no use for expectedJson. A value stays in the hidden
      // field for the way back to a JSON type; the save drops it (eval-svc-ui-001-07).
      // TEXT_CLOSE judges the output against a gold reference, so expectedText
      // is required. RUBRIC has no gold (it grades against the eval prompt), so
      // expectedText stays empty there — the editor only ever sets it for
      // TEXT_CLOSE, and the save drops it for every other type, so no "must be null"
      // rule is needed (that would trap the user behind a hidden field).
      if (
        data.evalType === EvalTypeENUM.TEXT_CLOSE &&
        (!data.expectedText || !data.expectedText.trim())
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['expectedText'],
          message: 'validation.expectedTextRequired',
        });
      }
      // RUBRIC requires an eval prompt (the requirements checklist). TEXT_CLOSE
      // leaves evalPrompt optional (the gold expectedText is the reference).
      if (
        REQUIRES_JUDGE.has(data.evalType) &&
        (!data.evalPrompt || !data.evalPrompt.trim())
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['evalPrompt'],
          message: 'validation.evalPromptRequiredAgent',
        });
      }
      return;
    }

    // JSON modes: expectedJson required
    if (data.expectedJson === null || data.expectedJson === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['expectedJson'],
        message: 'validation.expectedJsonRequired',
      });
    }
    if (data.expectedJson instanceof InvalidJson) {
      ctx.addIssue({ code: 'custom', path: ['expectedJson'], message: 'validation.invalidJson' });
    }

    // Judge-required JSON modes: evalPrompt required
    if (REQUIRES_JUDGE.has(data.evalType) && (!data.evalPrompt || !data.evalPrompt.trim())) {
      ctx.addIssue({
        code: 'custom',
        path: ['evalPrompt'],
        message: 'validation.evalPromptRequired',
      });
    }
  });

export type TestCaseEditForm = z.infer<typeof testCaseEditSchema>;

/** Eval types where the EvalPrompt field is REQUIRED (judge-required modes). */
export function evalTypeRequiresJudge(evalType: EvalTypeENUM): boolean {
  return REQUIRES_JUDGE.has(evalType);
}

/**
 * Eval types that SHOW the EvalPrompt field — the judge-required modes (where it
 * is required) plus TEXT_CLOSE (where it is OPTIONAL extra criteria layered on top
 * of the gold expectedText reference, H15). Distinct from evalTypeRequiresJudge,
 * which gates the required marker + validation.
 */
export function evalTypeShowsEvalPrompt(evalType: EvalTypeENUM): boolean {
  return REQUIRES_JUDGE.has(evalType) || evalType === EvalTypeENUM.TEXT_CLOSE;
}

/** Eval types that should show the ExpectedJson field (all JSON modes). */
export function evalTypeRequiresExpectedJson(evalType: EvalTypeENUM): boolean {
  return !TEXT_EVAL_TYPES.has(evalType);
}

/** Text eval types (H15) whose output is judged as free-form text, not JSON. */
export function evalTypeIsTextEval(evalType: EvalTypeENUM): boolean {
  return TEXT_EVAL_TYPES.has(evalType);
}

/**
 * Eval types that judge against a gold expectedText reference (TEXT_CLOSE only,
 * H15). RUBRIC is a text eval but has no gold reference.
 */
export function evalTypeRequiresExpectedText(evalType: EvalTypeENUM): boolean {
  return evalType === EvalTypeENUM.TEXT_CLOSE;
}

/** Eval types that use only programmatic comparison (no judge). */
export function evalTypeIsProgrammaticOnly(evalType: EvalTypeENUM): boolean {
  return PROGRAMMATIC_ONLY.has(evalType);
}
