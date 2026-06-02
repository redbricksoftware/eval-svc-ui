import type {
  Control,
  FieldErrors,
  UseFormClearErrors,
  UseFormSetError,
} from 'react-hook-form';
import { Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { EvalTypeENUM } from '@kineticflux/shared-dto/enums/eval-type.enum';
import { JsonEditor } from '../../../shared/JsonEditor';
import type { TestCaseEditForm } from './test-case-zod-schema';
import { evalTypeIsTextEval } from './test-case-zod-schema';
import { FieldError } from '../../../shared/FieldError';
import { EVAL_SVC_I18N_NS } from '../../../../i18n';

export interface ExpectedJsonFieldProps {
  control: Control<TestCaseEditForm>;
  errors: FieldErrors<TestCaseEditForm>;
  evalType: EvalTypeENUM;
  disabled?: boolean;
  setError: UseFormSetError<TestCaseEditForm>;
  clearErrors: UseFormClearErrors<TestCaseEditForm>;
}

export function ExpectedJsonField({
  control,
  errors,
  evalType,
  disabled,
  setError,
  clearErrors,
}: ExpectedJsonFieldProps) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  // Text evals (RUBRIC, TEXT_CLOSE) judge free-form text, not JSON — hide the
  // Expected JSON editor for them (H15).
  const isTextEval = evalTypeIsTextEval(evalType);

  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-gray-700">
        {t('expectedJson.label')}{' '}
        {isTextEval ? (
          <span className="text-gray-400 font-normal text-xs">{t('expectedJson.optional')}</span>
        ) : (
          <span className="text-red-500" aria-hidden="true">*</span>
        )}
      </label>

      {isTextEval ? (
        <div className="rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-400 select-none">
          {t('expectedJson.agentHelper')}
        </div>
      ) : (
        <Controller
          name="expectedJson"
          control={control}
          render={({ field }) => {
            const stringValue =
              field.value === null || field.value === undefined
                ? ''
                : typeof field.value === 'string'
                  ? field.value
                  : JSON.stringify(field.value, null, 2);

            return (
              <JsonEditor
                value={stringValue}
                onChange={(v) => {
                  if (!v.trim()) {
                    field.onChange(null);
                    clearErrors('expectedJson');
                    return;
                  }
                  try {
                    field.onChange(JSON.parse(v));
                    clearErrors('expectedJson');
                  } catch {
                    // Keep the raw string so the user can keep typing, but set
                    // a REAL form error so save is gated. The zod schema types
                    // expectedJson as z.unknown(), so an invalid-JSON string
                    // would otherwise pass validation and be submitted raw
                    // (prod-review HIGH: silently stored invalid JSON).
                    field.onChange(v);
                    setError('expectedJson', {
                      type: 'invalidJson',
                      message: 'validation.invalidJson',
                    });
                  }
                }}
                height="200px"
                readOnly={disabled}
              />
            );
          }}
        />
      )}

      <FieldError
        message={
          errors.expectedJson
            ? t(errors.expectedJson.message as string, {
                defaultValue: errors.expectedJson.message as string,
              })
            : undefined
        }
      />
    </div>
  );
}
