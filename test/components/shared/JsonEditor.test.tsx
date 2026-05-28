import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

// Replace CodeMirror with a plain textarea so we can drive onChange
// deterministically in jsdom (its contenteditable is not reliable here).
vi.mock('@uiw/react-codemirror', () => ({
  __esModule: true,
  default: ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
    <textarea
      data-testid="cm"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  ),
}));
// Stub the lang/lint imports so the editor's `extensions` array builds.
vi.mock('@codemirror/lang-json', () => ({ json: () => ({}), jsonParseLinter: () => () => [] }));
vi.mock('@codemirror/lint', () => ({ linter: () => ({}) }));

import { JsonEditor } from '../../../src/components/shared/JsonEditor';

describe('JsonEditor', () => {
  it('calls onValidJsonChange with parsed value for small valid JSON', () => {
    const onChange = vi.fn();
    const onValid = vi.fn();
    render(<JsonEditor value="" onChange={onChange} onValidJsonChange={onValid} />);
    fireEvent.change(screen.getByTestId('cm'), { target: { value: '{"a":1}' } });
    expect(onChange).toHaveBeenCalledWith('{"a":1}');
    expect(onValid).toHaveBeenCalledWith({ a: 1 });
  });

  it('does not call onValidJsonChange for invalid JSON', () => {
    const onChange = vi.fn();
    const onValid = vi.fn();
    render(<JsonEditor value="" onChange={onChange} onValidJsonChange={onValid} />);
    fireEvent.change(screen.getByTestId('cm'), { target: { value: '{not json' } });
    expect(onChange).toHaveBeenCalledWith('{not json');
    expect(onValid).not.toHaveBeenCalled();
  });

  // quality (E17): a multi-hundred-KB paste must NOT trigger a synchronous
  // JSON.parse on every keystroke. Above the guard the raw value still flows
  // through onChange, but the eager parse is skipped.
  it('skips the eager parse above the size threshold but still emits onChange', () => {
    const onChange = vi.fn();
    const onValid = vi.fn();
    render(<JsonEditor value="" onChange={onChange} onValidJsonChange={onValid} />);

    // > 256KB of valid JSON (a giant array of zeros).
    const huge = `[${'0,'.repeat(200_000)}0]`;
    expect(huge.length).toBeGreaterThan(256 * 1024);

    fireEvent.change(screen.getByTestId('cm'), { target: { value: huge } });
    expect(onChange).toHaveBeenCalledWith(huge);
    // Parse skipped despite being valid JSON.
    expect(onValid).not.toHaveBeenCalled();
  });
});
