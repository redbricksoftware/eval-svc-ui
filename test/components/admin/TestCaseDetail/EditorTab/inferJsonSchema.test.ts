import { describe, it, expect } from 'vitest';
import { inferJsonSchema } from '../../../../../src/components/admin/TestCaseDetail/EditorTab/inferJsonSchema';
import { InvalidJson } from '../../../../../src/components/admin/TestCaseDetail/EditorTab/test-case-zod-schema';

describe('inferJsonSchema', () => {
  it('returns null for non-objects, arrays, null, and InvalidJson', () => {
    expect(inferJsonSchema(null)).toBeNull();
    expect(inferJsonSchema(undefined)).toBeNull();
    expect(inferJsonSchema('hello')).toBeNull();
    expect(inferJsonSchema([1, 2])).toBeNull();
    expect(inferJsonSchema(new InvalidJson('{bad'))).toBeNull();
  });

  it('infers strict JSON Schema types without leaking ground-truth values', () => {
    const schema = inferJsonSchema({
      customer: 'Acme Corp',
      amount: 2400,
      taxRate: 0.08,
      paid: false,
      note: null,
      items: [{ sku: 'RENEWAL-1', qty: 1 }],
      emptyList: [],
    });

    expect(schema).toEqual({
      type: 'object',
      properties: {
        customer: { type: 'string' },
        amount: { type: 'integer' },
        taxRate: { type: 'number' },
        paid: { type: 'boolean' },
        note: { type: 'null' },
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              sku: { type: 'string' },
              qty: { type: 'integer' },
            },
            required: ['sku', 'qty'],
            additionalProperties: false,
          },
        },
        emptyList: { type: 'array' },
      },
      required: ['customer', 'amount', 'taxRate', 'paid', 'note', 'items', 'emptyList'],
      additionalProperties: false,
    });
    expect(JSON.stringify(schema)).not.toContain('Acme Corp');
    expect(JSON.stringify(schema)).not.toContain('2400');
    expect(JSON.stringify(schema)).not.toContain('RENEWAL-1');
  });
});
