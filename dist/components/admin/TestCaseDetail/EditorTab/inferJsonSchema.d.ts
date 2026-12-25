/**
 * Infers a strict JSON Schema (keys + types only, NO ground-truth literal values)
 * from an Expected JSON object so models can be constrained to the right shape
 * without leaking the expected answer.
 */
export declare function inferJsonSchema(value: unknown): Record<string, unknown> | null;
//# sourceMappingURL=inferJsonSchema.d.ts.map