import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { ExpectedTextField } from '../../../../../src/components/admin/TestCaseDetail/EditorTab/ExpectedTextField';
import { EvalTypeENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-type.enum';
import type { TestCaseEditForm } from '../../../../../src/components/admin/TestCaseDetail/EditorTab/test-case-zod-schema';

// The gold-reference field is shown ONLY for TEXT_CLOSE (H15). RUBRIC grades
// against the eval prompt (no gold) and JSON modes use the Expected JSON editor.
const HIDDEN_MODES = [
  EvalTypeENUM.JSON_EXACT,
  EvalTypeENUM.JSON_SCHEMA_ONLY,
  EvalTypeENUM.JSON_REQUIRED_EXACT,
  EvalTypeENUM.JSON_REQUIRED_CLOSE,
  EvalTypeENUM.JSON_EXACT_SHAPE_CLOSE,
  EvalTypeENUM.RUBRIC,
];

function Wrapper({ evalType }: { evalType: EvalTypeENUM }) {
  const {
    register,
    formState: { errors },
  } = useForm<TestCaseEditForm>({ defaultValues: { evalType } });
  return <ExpectedTextField register={register} errors={errors} evalType={evalType} />;
}

describe('ExpectedTextField', () => {
  HIDDEN_MODES.forEach((mode) => {
    it(`is hidden (renders nothing) for ${mode}`, () => {
      const { container } = render(<Wrapper evalType={mode} />);
      expect(screen.queryByRole('textbox')).toBeNull();
      expect(container.firstChild).toBeNull();
    });
  });

  it('shows a textarea with a required asterisk for TEXT_CLOSE', () => {
    render(<Wrapper evalType={EvalTypeENUM.TEXT_CLOSE} />);
    expect(screen.getByRole('textbox')).toBeTruthy();
    // required asterisk is rendered
    expect(document.querySelector('[aria-hidden="true"]')).toBeTruthy();
  });

  it('marks the textarea as aria-required for TEXT_CLOSE', () => {
    render(<Wrapper evalType={EvalTypeENUM.TEXT_CLOSE} />);
    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveAttribute('aria-required', 'true');
    expect(textarea).toHaveAttribute('id', 'expectedText');
  });
});
