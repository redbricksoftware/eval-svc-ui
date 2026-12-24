import type { UseFormRegister, FieldErrors } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { EvalTypeENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-type.enum';
import { evalTypeRequiresJudge, evalTypeShowsEvalPrompt } from './test-case-zod-schema';
import type { TestCaseEditForm } from './test-case-zod-schema';
import { FieldError } from '../../../shared/FieldError';
import { translateFieldError } from '../../../shared/translateFieldError';
import { EVAL_SVC_I18N_NS } from '../../../../i18n';

export interface EvalPromptFieldProps {
  register: UseFormRegister<TestCaseEditForm>;
  errors: FieldErrors<TestCaseEditForm>;
  evalType: EvalTypeENUM;
  disabled?: boolean;
}

export function EvalPromptField({ register, errors, evalType, disabled }: EvalPromptFieldProps) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  const isVisible = evalTypeShowsEvalPrompt(evalType);
  // Required for the judge modes; for TEXT_CLOSE the gold expectedText is the
  // reference and evalPrompt is optional extra criteria (H15).
  const isRequired = evalTypeRequiresJudge(evalType);

  if (!isVisible) {
    return null;
  }

  return (
    <div className="space-y-1">
      <label htmlFor="evalPrompt" className="block text-sm font-medium text-gray-700">
        {t('evalPrompt.label')}{' '}
        {isRequired ? (
          <span className="text-red-500" aria-hidden="true">*</span>
        ) : (
          <span className="text-gray-400 font-normal text-xs">{t('evalPrompt.optional')}</span>
        )}
      </label>
      <textarea
        id="evalPrompt"
        rows={10}
        disabled={disabled}
        placeholder={t(isRequired ? 'evalPrompt.placeholder' : 'evalPrompt.optionalPlaceholder')}
        className={[
          'w-full rounded-md border px-3 py-2 font-mono text-sm',
          'focus:outline-none focus:ring-2 focus:ring-blue-500',
          errors.evalPrompt ? 'border-red-500' : 'border-gray-300',
          disabled && 'bg-gray-50 opacity-60 cursor-not-allowed',
        ]
          .filter(Boolean)
          .join(' ')}
        aria-required={isRequired}
        aria-invalid={Boolean(errors.evalPrompt)}
        aria-describedby={errors.evalPrompt ? 'evalPrompt-error' : undefined}
        {...register('evalPrompt')}
      />
      <FieldError id="evalPrompt-error" message={translateFieldError(t, errors.evalPrompt?.message)} />
    </div>
  );
}
