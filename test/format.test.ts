import { describe, it, expect } from 'vitest';
import { formatCostUsd, formatAbsoluteDate } from '../src/format';

describe('format', () => {
  it('formats USD cost with 4 dp by default', () => {
    expect(formatCostUsd(0.1234)).toContain('0.1234');
    expect(formatCostUsd(0.1234)).toContain('$');
  });
  it('returns an em dash for null/undefined cost', () => {
    expect(formatCostUsd(null)).toBe('—');
    expect(formatCostUsd(undefined)).toBe('—');
  });
  it('formats an absolute date and falls back to the raw string on bad input', () => {
    expect(formatAbsoluteDate(null)).toBe('—');
    expect(formatAbsoluteDate('not-a-date')).toBe('not-a-date');
    expect(formatAbsoluteDate('2026-06-02T10:00:00Z').length).toBeGreaterThan(0);
  });
});
