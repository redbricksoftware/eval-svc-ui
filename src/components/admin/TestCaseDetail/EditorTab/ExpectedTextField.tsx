import type { UseFormRegister, FieldErrors } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { EvalTypeENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-type.enum';
import { evalTypeRequiresExpectedText } from './test-case-zod-schema';
import type { TestCaseEditForm } from './test-case-zod-schema';
import { FieldError } from '../../../shared/FieldError';
import { translateFieldError } from '../../../shared/translateFieldError';
import { EVAL_SVC_I18N_NS } from '../../../../i18n';

export interface ExpectedTextFieldProps {
  register: UseFormRegister<TestCaseEditForm>;
  errors: FieldErrors<TestCaseEditForm>;
  evalType: EvalTypeENUM;
  disabled?: boolean;
}

/**
 * Gold-reference editor for TEXT_CLOSE (H15). The judge compares the model's
 * free-form text output against this expected answer. Shown ONLY for TEXT_CLOSE:
 * RUBRIC grades against the eval prompt (no gold) and JSON modes use the Expected
 * JSON editor.
 */
export function ExpectedTextField({
  register,
  errors,
  evalType,
  disabled,
}: ExpectedTextFieldProps) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);

  if (!evalTypeRequiresExpectedText(evalType)) {
    return null;
  }

  return (
    <div className="space-y-1">
      <label htmlFor="expectedText" className="block text-sm font-medium text-gray-700">
        {t('expectedText.label')}{' '}
        <span className="text-red-500" aria-hidden="true">*</span>
      </label>
      <p className="text-xs text-gray-500">{t('expectedText.helper')}</p>
      <textarea
        id="expectedText"
        rows={6}
        disabled={disabled}
        placeholder={t('expectedText.placeholder')}
        className={[
          'w-full rounded-md border px-3 py-2 text-sm',
          'focus:outline-none focus:ring-2 focus:ring-blue-500',
          errors.expectedText ? 'border-red-500' : 'border-gray-300',
          disabled && 'bg-gray-50 opacity-60 cursor-not-allowed',
        ]
          .filter(Boolean)
          .join(' ')}
        aria-required="true"
        aria-invalid={Boolean(errors.expectedText)}
        aria-describedby={errors.expectedText ? 'expectedText-error' : undefined}
        {...register('expectedText')}
      />
      <FieldError
        id="expectedText-error"
        message={translateFieldError(t, errors.expectedText?.message)}
      />
    </div>
  );
}
