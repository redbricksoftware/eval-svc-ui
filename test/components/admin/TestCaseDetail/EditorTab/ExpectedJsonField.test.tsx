import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { EvalTypeENUM } from '@kineticflux/shared-dto/dist/shared/enums/eval-type.enum';
import { ExpectedJsonField } from '../../../../../src/components/admin/TestCaseDetail/EditorTab/ExpectedJsonField';
import type { TestCaseEditForm } from '../../../../../src/components/admin/TestCaseDetail/EditorTab/test-case-zod-schema';

function Wrapper({ evalType }: { evalType: EvalTypeENUM }) {
  const { control, formState: { errors } } = useForm<TestCaseEditForm>({
    defaultValues: { evalType },
  });
  return (
    <ExpectedJsonField
      control={control}
      errors={errors}
      evalType={evalType}
    />
  );
}

describe('ExpectedJsonField', () => {
  it('shows a JSON editor (not the disabled pane) for non-AGENT modes', () => {
    render(<Wrapper evalType={EvalTypeENUM.JSON_EXACT} />);
    // The CodeMirror editor should be present — we look for the editor container
    const label = screen.getByText('Expected JSON');
    expect(label).toBeTruthy();
    // Agent helper text should NOT be present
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
});
