import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { EvalPromptField } from '../../../../../src/components/admin/TestCaseDetail/EditorTab/EvalPromptField';
import { EvalTypeENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-type.enum';
import type { TestCaseEditForm } from '../../../../../src/components/admin/TestCaseDetail/EditorTab/test-case-zod-schema';

// Modes where the eval prompt field is hidden: the programmatic JSON modes (no
// judge). TEXT_CLOSE is no longer here — it shows the field as OPTIONAL (H15).
const PROGRAMMATIC_MODES = [
  EvalTypeENUM.JSON_EXACT,
  EvalTypeENUM.JSON_SCHEMA_ONLY,
  EvalTypeENUM.JSON_REQUIRED_EXACT,
];

const JUDGE_MODES = [
  EvalTypeENUM.JSON_REQUIRED_CLOSE,
  EvalTypeENUM.JSON_EXACT_SHAPE_CLOSE,
  EvalTypeENUM.RUBRIC,
];

function Wrapper({ evalType }: { evalType: EvalTypeENUM }) {
  const { register, formState: { errors } } = useForm<TestCaseEditForm>({
    defaultValues: { evalType },
  });
  return (
    <EvalPromptField
      register={register}
      errors={errors}
      evalType={evalType}
    />
  );
}

describe('EvalPromptField', () => {
  PROGRAMMATIC_MODES.forEach((mode) => {
    it(`is hidden (renders nothing) for programmatic mode: ${mode}`, () => {
      const { container } = render(<Wrapper evalType={mode} />);
      expect(screen.queryByRole('textbox')).toBeNull();
      // Component returns null — nothing rendered inside the wrapper
      expect(container.firstChild).toBeNull();
    });
  });

  JUDGE_MODES.forEach((mode) => {
    it(`shows textarea with required asterisk for judge mode: ${mode}`, () => {
      render(<Wrapper evalType={mode} />);
      const textarea = screen.getByRole('textbox');
      expect(textarea).toBeTruthy();
      // required asterisk is rendered
      expect(document.querySelector('[aria-hidden="true"]')).toBeTruthy();
    });

    it(`marks textarea as aria-required for ${mode}`, () => {
      render(<Wrapper evalType={mode} />);
      const textarea = screen.getByRole('textbox');
      expect(textarea).toHaveAttribute('aria-required', 'true');
    });
  });

  describe('TEXT_CLOSE (optional extra criteria)', () => {
    it('shows the textarea', () => {
      render(<Wrapper evalType={EvalTypeENUM.TEXT_CLOSE} />);
      expect(screen.getByRole('textbox')).toBeTruthy();
    });

    it('does NOT mark the textarea aria-required (it is optional)', () => {
      render(<Wrapper evalType={EvalTypeENUM.TEXT_CLOSE} />);
      const textarea = screen.getByRole('textbox');
      expect(textarea).not.toHaveAttribute('aria-required', 'true');
    });
  });
});
