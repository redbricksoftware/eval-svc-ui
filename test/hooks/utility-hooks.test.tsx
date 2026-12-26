import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useDebounce } from '../../src/hooks/useDebounce';
import { useOneAtATime } from '../../src/hooks/useOneAtATime';

describe('utility hooks', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('useDebounce delays value updates and resets timer on rapid changes', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      { initialProps: { value: 'a', delay: 200 } },
    );

    expect(result.current).toBe('a');
    rerender({ value: 'ab', delay: 200 });
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(result.current).toBe('a');

    rerender({ value: 'abc', delay: 200 });
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(result.current).toBe('a');

    act(() => {
      vi.advanceTimersByTime(50);
    });
    expect(result.current).toBe('abc');
  });

  it('useOneAtATime blocks re-entrant calls until done() is invoked', () => {
    const { result } = renderHook(() => useOneAtATime());
    const run = result.current;

    let doneFn: (() => void) | null = null;
    const calls: string[] = [];

    run((done) => {
      calls.push('first');
      doneFn = done;
    });
    run(() => {
      calls.push('ignored');
    });
    expect(calls).toEqual(['first']);

    doneFn!();
    run((done) => {
      calls.push('second');
      done();
    });
    expect(calls).toEqual(['first', 'second']);
  });
});
