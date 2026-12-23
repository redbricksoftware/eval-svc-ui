import React, { useEffect } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { useForm, useWatch } from 'react-hook-form';
import { EvalTypeENUM } from '@kineticflux/shared-dto/enums/eval-type.enum';
import { ExpectedJsonField } from '../../../../../src/components/admin/TestCaseDetail/EditorTab/ExpectedJsonField';
import type { TestCaseEditForm } from '../../../../../src/components/admin/TestCaseDetail/EditorTab/test-case-zod-schema';

// Mock JsonEditor (CodeMirror) with a plain textarea so we can deterministically
// drive onChange in jsdom — CodeMirror's contenteditable is not reliably
// editable under jsdom.
vi.mock('../../../../../src/components/shared/JsonEditor', () => ({
  JsonEditor: ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
    <textarea
      data-testid="json-editor"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  ),
}));

function Wrapper({
  evalType,
  onErrors,
}: {
  evalType: EvalTypeENUM;
  onErrors?: (hasExpectedJsonError: boolean) => void;
}) {
  const {
    control,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<TestCaseEditForm>({ defaultValues: { evalType } });
  onErrors?.(Boolean(errors.expectedJson));
  return (
    <ExpectedJsonField
      control={control}
      errors={errors}
      evalType={evalType}
      setError={setError}
      clearErrors={clearErrors}
    />
  );
}

describe('ExpectedJsonField', () => {
  it('shows a JSON editor (not the disabled pane) for JSON modes', () => {
    render(<Wrapper evalType={EvalTypeENUM.JSON_EXACT} />);
    const label = screen.getByText('Expected JSON');
    expect(label).toBeTruthy();
    expect(screen.queryByText(/not used for text eval modes/i)).toBeNull();
  });

  it('shows disabled helper pane for RUBRIC (text eval) mode', () => {
    render(<Wrapper evalType={EvalTypeENUM.RUBRIC} />);
    expect(screen.getByText(/does not apply to Rubric or Text Close/i)).toBeTruthy();
  });

  it('shows disabled helper pane for TEXT_CLOSE (text eval) mode', () => {
    render(<Wrapper evalType={EvalTypeENUM.TEXT_CLOSE} />);
    expect(screen.getByText(/does not apply to Rubric or Text Close/i)).toBeTruthy();
  });

  it('shows "(not used for text eval modes)" label text for a text eval', () => {
    render(<Wrapper evalType={EvalTypeENUM.RUBRIC} />);
    expect(screen.getByText(/not used for text eval modes/i)).toBeTruthy();
  });

  // EVALUI-XUX-002: the <label> has no htmlFor and JsonEditor (CodeMirror)
  // doesn't forward arbitrary DOM props, so the editable region needs a
  // wrapping role="group" aria-label to have an accessible name at all.
  it('labels the JSON editor via a wrapping group (accessible name)', () => {
    render(<Wrapper evalType={EvalTypeENUM.JSON_EXACT} />);
    expect(screen.getByRole('group', { name: 'Expected JSON' })).toBeTruthy();
  });

  it('shows required asterisk for JSON modes', () => {
    render(<Wrapper evalType={EvalTypeENUM.JSON_REQUIRED_CLOSE} />);
    const asterisk = document.querySelector('[aria-hidden="true"]');
    expect(asterisk?.textContent).toBe('*');
  });

  // HIGH: invalid JSON used to be stored as a raw string and silently
  // submitted (z.unknown() in the schema accepts anything). The field must now
  // surface a form error so Save is gated.
  it('sets a form error on invalid JSON (does not silently accept it)', () => {
    let hadError = false;
    render(
      <Wrapper
        evalType={EvalTypeENUM.JSON_EXACT}
        onErrors={(e) => {
          hadError = hadError || e;
        }}
      />,
    );
    const editor = screen.getByTestId('json-editor');
    fireEvent.change(editor, { target: { value: '{ not valid json' } });
    // The error message renders, gating Save in the parent.
    expect(screen.getByText(/invalid json/i)).toBeTruthy();
  });

  it('clears the error once the JSON becomes valid', () => {
    render(<Wrapper evalType={EvalTypeENUM.JSON_EXACT} />);
    const editor = screen.getByTestId('json-editor');
    fireEvent.change(editor, { target: { value: '{ bad' } });
    expect(screen.getByText(/invalid json/i)).toBeTruthy();
    fireEvent.change(editor, { target: { value: '{"ok": true}' } });
    expect(screen.queryByText(/invalid json/i)).toBeNull();
  });

  it('clears the error when the value is emptied', () => {
    render(<Wrapper evalType={EvalTypeENUM.JSON_EXACT} />);
    const editor = screen.getByTestId('json-editor');
    fireEvent.change(editor, { target: { value: '{ bad' } });
    expect(screen.getByText(/invalid json/i)).toBeTruthy();
    fireEvent.change(editor, { target: { value: '' } });
    expect(screen.queryByText(/invalid json/i)).toBeNull();
  });

  // L3: typing valid compact JSON must NOT be reformatted/pretty-printed on the
  // next render (which disturbs the cursor/whitespace mid-typing). The editor
  // keeps the raw text; parsed-or-error is projected into the form separately.
  it('keeps the raw typed string for valid JSON (no reformat-on-valid)', () => {
    render(<Wrapper evalType={EvalTypeENUM.JSON_REQUIRED_CLOSE} />);
    const editor = screen.getByTestId('json-editor') as HTMLTextAreaElement;
    fireEvent.change(editor, { target: { value: '{"a":1}' } });
    // The displayed value stays exactly as typed — not pretty-printed to
    // `{\n  "a": 1\n}`.
    expect(editor.value).toBe('{"a":1}');
  });

  it('keeps expected JSON that has a "target" key as it is (eval-svc-ui-001-02)', () => {
    const onValue = vi.fn();
    function Form() {
      const { control, setError, clearErrors, formState: { errors } } = useForm<TestCaseEditForm>({ defaultValues: { evalType: EvalTypeENUM.JSON_EXACT } });
      const value = useWatch({ control, name: 'expectedJson' });
      useEffect(() => onValue(value), [value]);
      return <ExpectedJsonField control={control} errors={errors} evalType={EvalTypeENUM.JSON_EXACT} setError={setError} clearErrors={clearErrors} />;
    }
    render(<Form />);
    const json = { target: { value: 'Berlin' }, type: 'move' };
    fireEvent.change(screen.getByTestId('json-editor'), { target: { value: JSON.stringify(json) } });
    expect(onValue).toHaveBeenLastCalledWith(json);
  });
});
