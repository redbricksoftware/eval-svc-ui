import React from 'react';
import type { UseFormRegister, FieldErrors } from 'react-hook-form';
import { EvalTypeENUM } from '@kineticflux/shared-dto/dist/shared/enums/eval-type.enum';
import { evalTypeRequiresJudge } from './test-case-zod-schema';
import type { TestCaseEditForm } from './test-case-zod-schema';

const STRINGS = {
  label: 'Eval Prompt',
  required: '(required)',
  hiddenHelper: 'Not used for this eval mode — comparison is fully programmatic.',
  placeholder:
    'Describe how the judge should compare the expected and actual output. E.g. "Consider minor date formatting differences as equivalent."',
};

export interface EvalPromptFieldProps {
  register: UseFormRegister<TestCaseEditForm>;
  errors: FieldErrors<TestCaseEditForm>;
  evalType: EvalTypeENUM;
  disabled?: boolean;
}

export function EvalPromptField({ register, errors, evalType, disabled }: EvalPromptFieldProps) {
  const isVisible = evalTypeRequiresJudge(evalType);

  if (!isVisible) {
    return (
      <div className="space-y-1">
        <label className="block text-sm font-medium text-gray-400">{STRINGS.label}</label>
        <div className="rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-400 select-none">
          {STRINGS.hiddenHelper}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <label htmlFor="evalPrompt" className="block text-sm font-medium text-gray-700">
        {STRINGS.label}{' '}
        <span className="text-red-500" aria-hidden="true">*</span>
      </label>
      <textarea
        id="evalPrompt"
        rows={10}
        disabled={disabled}
        placeholder={STRINGS.placeholder}
        className={[
          'w-full rounded-md border px-3 py-2 font-mono text-sm',
          'focus:outline-none focus:ring-2 focus:ring-blue-500',
          errors.evalPrompt ? 'border-red-500' : 'border-gray-300',
          disabled && 'bg-gray-50 opacity-60 cursor-not-allowed',
        ]
          .filter(Boolean)
          .join(' ')}
        aria-required="true"
        aria-invalid={Boolean(errors.evalPrompt)}
        aria-describedby={errors.evalPrompt ? 'evalPrompt-error' : undefined}
        {...register('evalPrompt')}
      />
      {errors.evalPrompt && (
        <p id="evalPrompt-error" className="text-xs text-red-600" role="alert">
          {errors.evalPrompt.message as string}
        </p>
      )}
    </div>
  );
}
