import { describe, expect, it, vi } from 'vitest';
import type { TFunction } from 'i18next';
import { translateFieldError } from '../../../src/components/shared/translateFieldError';

describe('translateFieldError', () => {
  it('returns undefined when message is empty or missing', () => {
    const t = vi.fn() as unknown as TFunction;
    expect(translateFieldError(t, undefined)).toBeUndefined();
    expect(translateFieldError(t, '')).toBeUndefined();
    expect(t).not.toHaveBeenCalled();
  });

  it('delegates to i18n t() with defaultValue fallback to raw server message', () => {
    const t = vi.fn((key: string, opts?: { defaultValue?: string }) =>
      key === 'errors.required' ? 'This field is required' : (opts?.defaultValue ?? key),
    ) as unknown as TFunction;

    expect(translateFieldError(t, 'errors.required')).toBe('This field is required');
    expect(translateFieldError(t, 'Raw server message')).toBe('Raw server message');
  });
});
