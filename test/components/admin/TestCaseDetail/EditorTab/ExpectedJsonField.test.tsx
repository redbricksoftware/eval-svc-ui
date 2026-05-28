import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { useForm } from 'react-hook-form';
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
  it('shows a JSON editor (not the disabled pane) for non-AGENT modes', () => {
    render(<Wrapper evalType={EvalTypeENUM.JSON_EXACT} />);
    const label = screen.getByText('Expected JSON');
    expect(label).toBeTruthy();
    expect(screen.queryByText(/not used for agent mode/i)).toBeNull();
  });

  it('shows disabled helper pane for AGENT mode', () => {
    render(<Wrapper evalType={EvalTypeENUM.AGENT} />);
    expect(screen.getByText(/not used in agent mode/i)).toBeTruthy();
  });

  it('shows "(not used for Agent mode)" label text for AGENT', () => {
    render(<Wrapper evalType={EvalTypeENUM.AGENT} />);
    expect(screen.getByText(/not used for agent mode/i)).toBeTruthy();
  });

  it('shows required asterisk for non-AGENT modes', () => {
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
});
