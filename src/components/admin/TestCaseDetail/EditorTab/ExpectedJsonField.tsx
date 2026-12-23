import { useState } from 'react';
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
import { translateFieldError } from '../../../shared/translateFieldError';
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
        // The <label> above has no htmlFor and JsonEditor (CodeMirror) doesn't
        // forward arbitrary DOM props, so the editable region would otherwise
        // have no accessible name (EVALUI-XUX-002). Label it via a wrapping
        // group instead, mirroring InputDataField's JSON-mode fix (N9).
        <div role="group" aria-label={t('expectedJson.label')}>
          <Controller
            name="expectedJson"
            control={control}
            render={({ field }) => (
              <ExpectedJsonEditor
                value={field.value}
                // As an event: react-hook-form takes an object with a "target" for one, and
                // expected JSON may have such a key.
                onChange={(value) => field.onChange({ target: { value } })}
                disabled={disabled}
                setError={setError}
                clearErrors={clearErrors}
              />
            )}
          />
        </div>
      )}

      <FieldError message={translateFieldError(t, errors.expectedJson?.message)} />
    </div>
  );
}

/**
 * JSON editor that keeps the user's RAW typed text locally and projects
 * parsed-or-error into the form, instead of re-stringifying the parsed form
 * value on every render. The old inline version recomputed
 * `JSON.stringify(field.value, null, 2)` each render, so the moment the typed
 * JSON became valid it was replaced with a pretty-printed copy — disturbing the
 * cursor and whitespace mid-typing (L3). Here the editor text is re-synced only
 * when the form value changes from OUTSIDE (hydration / eval-type switch); after
 * the user types, `lastSync` is set to the same value pushed into the form, so
 * the external-sync branch stays false and the text is never re-formatted.
 */
function ExpectedJsonEditor({
  value,
  onChange,
  disabled,
  setError,
  clearErrors,
}: {
  value: unknown;
  onChange: (v: unknown) => void;
  disabled?: boolean;
  setError: UseFormSetError<TestCaseEditForm>;
  clearErrors: UseFormClearErrors<TestCaseEditForm>;
}) {
  const toEditorString = (v: unknown): string =>
    v === null || v === undefined ? '' : typeof v === 'string' ? v : JSON.stringify(v, null, 2);
  // A stable signature of a form value, independent of object identity. RHF
  // structurally clones values on read-back, so a reference compare (`value !==
  // ref`) would always fire and re-pretty-print mid-typing. Comparing canonical
  // signatures instead means the external-sync branch only fires when the form
  // value actually represents different DATA than what the user has typed.
  const toSignature = (v: unknown): string =>
    v === null || v === undefined
      ? ''
      : typeof v === 'string'
        ? `s:${v}`
        : `j:${JSON.stringify(v)}`;
  const [rawText, setRawText] = useState(() => toEditorString(value));
  // The signature of the form value we last reflected into `rawText`. Held in
  // STATE (not a ref) so the adjust-during-render pattern below is compiler-safe
  // — the React Compiler lint forbids reading/writing refs during render.
  const [lastSyncSig, setLastSyncSig] = useState(() => toSignature(value));
  // Re-sync the editor text only when the form value changes from OUTSIDE
  // (hydration / eval-type switch). After the user types, lastSyncSig is set to
  // the signature of the SAME value we push into the form, so this branch stays
  // false and the editor text is never re-pretty-printed mid-typing. This is the
  // documented React "adjust state during render" pattern (no effect needed).
  const incomingSig = toSignature(value);
  if (incomingSig !== lastSyncSig) {
    setLastSyncSig(incomingSig);
    setRawText(toEditorString(value));
  }
  return (
    <JsonEditor
      value={rawText}
      onChange={(v) => {
        setRawText(v);
        if (!v.trim()) {
          setLastSyncSig(toSignature(null));
          onChange(null);
          clearErrors('expectedJson');
          return;
        }
        try {
          const parsed: unknown = JSON.parse(v);
          setLastSyncSig(toSignature(parsed));
          onChange(parsed);
          clearErrors('expectedJson');
        } catch {
          // Keep the raw string so the user can keep typing, but set a REAL form
          // error so save is gated. The zod schema types expectedJson as
          // z.unknown(), so an invalid-JSON string would otherwise pass
          // validation and be submitted raw (prod-review HIGH).
          setLastSyncSig(toSignature(v));
          onChange(v);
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
}
