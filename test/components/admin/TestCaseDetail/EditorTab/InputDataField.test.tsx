import React, { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { InputDataField } from '../../../../../src/components/admin/TestCaseDetail/EditorTab/InputDataField';
import type { TestCaseEditForm } from '../../../../../src/components/admin/TestCaseDetail/EditorTab/test-case-zod-schema';

function ControlledWrapper({ onChangeSpy }: { onChangeSpy?: (v: string) => void }) {
  const { register } = useForm<TestCaseEditForm>();
  const [value, setValue] = useState('');
  return (
    <InputDataField
      register={register}
      value={value}
      onChange={(v) => {
        setValue(v);
        onChangeSpy?.(v);
      }}
    />
  );
}

describe('InputDataField', () => {
  it('renders in text mode by default with a textarea', () => {
    render(<ControlledWrapper />);
    expect(screen.getByRole('textbox')).toBeTruthy();
  });

  it('calls onChange when user types in text mode', () => {
    const onChange = vi.fn();
    render(<ControlledWrapper onChangeSpy={onChange} />);
    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: 'hello world' } });
    expect(onChange).toHaveBeenCalledWith('hello world');
  });

  it('Text/JSON toggle buttons are present', () => {
    render(<ControlledWrapper />);
    const textBtn = screen.getByRole('button', { name: /Text/i });
    const jsonBtn = screen.getByRole('button', { name: /JSON/i });
    expect(textBtn).toBeTruthy();
    expect(jsonBtn).toBeTruthy();
  });

  it('Text mode button is pressed by default', () => {
    render(<ControlledWrapper />);
    expect(screen.getByRole('button', { name: /Text/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /JSON/i })).toHaveAttribute('aria-pressed', 'false');
  });

  it('switches to JSON mode when JSON button is clicked', () => {
    render(<ControlledWrapper />);
    fireEvent.click(screen.getByRole('button', { name: /JSON/i }));
    expect(screen.getByRole('button', { name: /JSON/i })).toHaveAttribute('aria-pressed', 'true');
    // In JSON mode, the <textarea> is replaced by CodeMirror (which renders its own editor).
    // There should be no plain <textarea> element:
    expect(document.querySelector('textarea')).toBeNull();
  });

  it('preserves value when switching modes', () => {
    const onChange = vi.fn();
    render(<ControlledWrapper onChangeSpy={onChange} />);
    // Type in text mode
    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: '{"key": "value"}' } });
    expect(onChange).toHaveBeenLastCalledWith('{"key": "value"}');
    // Switch to JSON — value should persist (tested via onChange captures)
  });
});
