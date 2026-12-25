import { InvalidJson } from './test-case-zod-schema';

function inferNode(value: unknown): Record<string, unknown> {
  if (value === null) return { type: 'null' };
  if (typeof value === 'boolean') return { type: 'boolean' };
  if (typeof value === 'number') {
    return { type: Number.isInteger(value) ? 'integer' : 'number' };
  }
  if (typeof value === 'string') return { type: 'string' };
  if (Array.isArray(value)) {
    if (value.length === 0) return { type: 'array' };
    return { type: 'array', items: inferNode(value[0]) };
  }
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const properties: Record<string, unknown> = {};
    const required: string[] = [];
    for (const [k, v] of Object.entries(obj)) {
      properties[k] = inferNode(v);
      required.push(k);
    }
    return {
      type: 'object',
      properties,
      required,
      additionalProperties: false,
    };
  }
  return {};
}

/**
 * Infers a strict JSON Schema (keys + types only, NO ground-truth literal values)
 * from an Expected JSON object so models can be constrained to the right shape
 * without leaking the expected answer.
 */
export function inferJsonSchema(value: unknown): Record<string, unknown> | null {
  if (
    value === null ||
    value === undefined ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    value instanceof InvalidJson
  ) {
    return null;
  }
  return inferNode(value);
}
