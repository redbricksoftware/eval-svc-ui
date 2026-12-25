import { z } from 'zod';
import { EvalOutputEnforcementENUM, EvalOutputFormatENUM, EvalProviderENUM, EvalTypeENUM } from '@redbricksoftware/eval-svc-sdk/types';
/** What was typed as expected JSON and is none. It is the value of the field, so no save can take it for JSON. */
export declare class InvalidJson {
    readonly text: string;
    constructor(text: string);
}
/**
 * Every field name the form actually renders, derived from the schema so it
 * cannot drift. A server-reported field error naming anything outside this set
 * has no rendered FieldError to land on, so the editor routes it to the global
 * banner instead of setError()-ing it into a path nobody displays.
 */
export declare const TEST_CASE_FORM_FIELD_NAMES: ReadonlySet<string>;
export declare const testCaseEditSchema: z.ZodObject<{
    name: z.ZodString;
    description: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    systemPrompt: z.ZodString;
    userPrompt: z.ZodString;
    inputData: z.ZodDefault<z.ZodString>;
    evalType: z.ZodEnum<typeof EvalTypeENUM>;
    outputFormat: z.ZodDefault<z.ZodNullable<z.ZodEnum<typeof EvalOutputFormatENUM>>>;
    outputSchema: z.ZodDefault<z.ZodNullable<z.ZodUnknown>>;
    outputSample: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    outputEnforcement: z.ZodDefault<z.ZodEnum<typeof EvalOutputEnforcementENUM>>;
    judgeModelProvider: z.ZodDefault<z.ZodNullable<z.ZodEnum<typeof EvalProviderENUM>>>;
    judgeModelId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    scheduleEnabled: z.ZodDefault<z.ZodBoolean>;
    scheduleCron: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    webhookEnabled: z.ZodDefault<z.ZodBoolean>;
    expectedJson: z.ZodDefault<z.ZodNullable<z.ZodUnknown>>;
    expectedText: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    evalPrompt: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    models: z.ZodArray<z.ZodObject<{
        provider: z.ZodEnum<typeof EvalProviderENUM>;
        modelId: z.ZodString;
    }, z.core.$strip>>;
    tags: z.ZodDefault<z.ZodArray<z.ZodString>>;
    attachments: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        sha256: z.ZodString;
        mimeType: z.ZodEnum<{
            "image/jpeg": "image/jpeg";
            "image/png": "image/png";
            "image/webp": "image/webp";
        }>;
        filename: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>>;
    enabled: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>;
export type TestCaseEditForm = z.infer<typeof testCaseEditSchema>;
/** Eval types where the EvalPrompt field is REQUIRED (judge-required modes). */
export declare function evalTypeRequiresJudge(evalType: EvalTypeENUM): boolean;
/**
 * Eval types that SHOW the EvalPrompt field — the judge-required modes (where it
 * is required) plus TEXT_CLOSE (where it is OPTIONAL extra criteria layered on top
 * of the gold expectedText reference, H15). Distinct from evalTypeRequiresJudge,
 * which gates the required marker + validation.
 */
export declare function evalTypeShowsEvalPrompt(evalType: EvalTypeENUM): boolean;
/** Eval types that should show the ExpectedJson field (all JSON modes). */
export declare function evalTypeRequiresExpectedJson(evalType: EvalTypeENUM): boolean;
/** Text eval types (H15) whose output is judged as free-form text, not JSON. */
export declare function evalTypeIsTextEval(evalType: EvalTypeENUM): boolean;
/**
 * Eval types that judge against a gold expectedText reference (TEXT_CLOSE only,
 * H15). RUBRIC is a text eval but has no gold reference.
 */
export declare function evalTypeRequiresExpectedText(evalType: EvalTypeENUM): boolean;
/** Eval types that use only programmatic comparison (no judge). */
export declare function evalTypeIsProgrammaticOnly(evalType: EvalTypeENUM): boolean;
//# sourceMappingURL=test-case-zod-schema.d.ts.map