import { useState } from 'react';
import {
  Controller,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
  type UseFormSetValue,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import {
  EvalOutputEnforcementENUM,
  EvalOutputFormatENUM,
  type EvalTypeENUM,
} from '@redbricksoftware/eval-svc-sdk/types';
import { JsonEditor } from '../../../shared/JsonEditor';
import { FieldError } from '../../../shared/FieldError';
import { translateFieldError } from '../../../shared/translateFieldError';
import { EVAL_SVC_I18N_NS } from '../../../../i18n';
import {
  InvalidJson,
  evalTypeIsTextEval,
  type TestCaseEditForm,
} from './test-case-zod-schema';
import { inferJsonSchema } from './inferJsonSchema';

export interface OutputContractSectionProps {
  control: Control<TestCaseEditForm>;
  register: UseFormRegister<TestCaseEditForm>;
  setValue: UseFormSetValue<TestCaseEditForm>;
  errors: FieldErrors<TestCaseEditForm>;
  evalType: EvalTypeENUM;
  expectedJson: unknown;
  disabled?: boolean;
}

const FORMAT_OPTIONS: EvalOutputFormatENUM[] = [
  EvalOutputFormatENUM.JSON,
  EvalOutputFormatENUM.XML,
  EvalOutputFormatENUM.TEXT,
];

const FORMAT_LABEL_KEYS: Record<EvalOutputFormatENUM, string> = {
  [EvalOutputFormatENUM.JSON]: 'outputContract.formats.JSON',
  [EvalOutputFormatENUM.XML]: 'outputContract.formats.XML',
  [EvalOutputFormatENUM.TEXT]: 'outputContract.formats.TEXT',
};

const ENFORCEMENT_OPTIONS: EvalOutputEnforcementENUM[] = [
  EvalOutputEnforcementENUM.NONE,
  EvalOutputEnforcementENUM.PROMPT,
  EvalOutputEnforcementENUM.NATIVE,
];

const ENFORCEMENT_LABEL_KEYS: Record<EvalOutputEnforcementENUM, string> = {
  [EvalOutputEnforcementENUM.NONE]: 'outputContract.enforcements.NONE',
  [EvalOutputEnforcementENUM.PROMPT]: 'outputContract.enforcements.PROMPT',
  [EvalOutputEnforcementENUM.NATIVE]: 'outputContract.enforcements.NATIVE',
};

const ENFORCEMENT_HINT_KEYS: Record<EvalOutputEnforcementENUM, string> = {
  [EvalOutputEnforcementENUM.NONE]: 'outputContract.enforcementHints.NONE',
  [EvalOutputEnforcementENUM.PROMPT]: 'outputContract.enforcementHints.PROMPT',
  [EvalOutputEnforcementENUM.NATIVE]: 'outputContract.enforcementHints.NATIVE',
};

export function OutputContractSection({
  control,
  register,
  setValue,
  errors,
  evalType,
  expectedJson,
  disabled = false,
}: OutputContractSectionProps) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  const isTextEval = evalTypeIsTextEval(evalType);

  const outputFormat = useWatch({ control, name: 'outputFormat' });
  const outputSchema = useWatch({ control, name: 'outputSchema' });
  const outputEnforcement = useWatch({ control, name: 'outputEnforcement' });

  const effectiveFormat: EvalOutputFormatENUM =
    outputFormat ??
    (isTextEval ? EvalOutputFormatENUM.TEXT : EvalOutputFormatENUM.JSON);

  const inferredCandidate = inferJsonSchema(expectedJson);
  const canInfer = !disabled && inferredCandidate !== null;
  const schemaInvalid = outputSchema instanceof InvalidJson;
  const schemaErrorMessage = schemaInvalid
    ? 'validation.invalidJson'
    : errors.outputSchema?.message;

  const handleFormatSelect = (next: EvalOutputFormatENUM) => {
    setValue('outputFormat', next, { shouldValidate: true, shouldDirty: true });
    if (
      next !== EvalOutputFormatENUM.JSON &&
      outputEnforcement === EvalOutputEnforcementENUM.NATIVE
    ) {
      setValue('outputEnforcement', EvalOutputEnforcementENUM.PROMPT, {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
  };

  const handleInfer = () => {
    if (!inferredCandidate) return;
    setValue('outputSchema', inferredCandidate, {
      shouldValidate: true,
      shouldDirty: true,
    });
    if (outputEnforcement === EvalOutputEnforcementENUM.NONE) {
      setValue('outputEnforcement', EvalOutputEnforcementENUM.NATIVE, {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
  };

  const samplePlaceholder =
    effectiveFormat === EvalOutputFormatENUM.XML
      ? t('outputContract.samplePlaceholderXml')
      : effectiveFormat === EvalOutputFormatENUM.JSON
        ? t('outputContract.samplePlaceholderJson')
        : t('outputContract.samplePlaceholderText');

  return (
    <section
      className="space-y-4 rounded-md border border-gray-200 bg-gray-50/60 p-4"
      aria-label={t('outputContract.heading')}
    >
      <div>
        <h3 className="text-sm font-medium text-gray-800">
          {t('outputContract.heading')}
        </h3>
        <p className="mt-0.5 text-xs text-gray-500">
          {t('outputContract.subheading')}
        </p>
      </div>

      {/* 1. Output Format */}
      <div className="space-y-1.5">
        <span className="block text-xs font-medium text-gray-700">
          {t('outputContract.formatLabel')}
        </span>
        <div
          role="group"
          aria-label={t('outputContract.formatLabel')}
          className="inline-flex rounded-md border border-gray-300 bg-white overflow-hidden text-xs"
        >
          {FORMAT_OPTIONS.map((fmt) => {
            const isSelected = effectiveFormat === fmt;
            const lockedOut =
              !isTextEval && fmt !== EvalOutputFormatENUM.JSON;
            return (
              <button
                key={fmt}
                type="button"
                aria-pressed={isSelected}
                disabled={disabled || lockedOut}
                onClick={() => handleFormatSelect(fmt)}
                className={[
                  'px-3 py-1.5 font-medium transition-colors border-r last:border-r-0 border-gray-300',
                  'focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-500',
                  isSelected
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-50',
                  (disabled || lockedOut) && 'opacity-50 cursor-not-allowed',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {t(FORMAT_LABEL_KEYS[fmt])}
              </button>
            );
          })}
        </div>
        {!isTextEval && (
          <p className="text-xs text-gray-500">
            {t('outputContract.jsonLockedHint')}
          </p>
        )}
      </div>

      {/* 2. Enforcement Mode */}
      <div className="space-y-1.5">
        <span className="block text-xs font-medium text-gray-700">
          {t('outputContract.enforcementLabel')}
        </span>
        <div
          role="group"
          aria-label={t('outputContract.enforcementLabel')}
          className="inline-flex rounded-md border border-gray-300 bg-white overflow-hidden text-xs"
        >
          {ENFORCEMENT_OPTIONS.map((mode) => {
            const isSelected = outputEnforcement === mode;
            const nativeUnavailable =
              mode === EvalOutputEnforcementENUM.NATIVE &&
              effectiveFormat !== EvalOutputFormatENUM.JSON;
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={isSelected}
                disabled={disabled || nativeUnavailable}
                onClick={() =>
                  setValue('outputEnforcement', mode, {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
                className={[
                  'px-3 py-1.5 font-medium transition-colors border-r last:border-r-0 border-gray-300',
                  'focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-500',
                  isSelected
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-50',
                  (disabled || nativeUnavailable) &&
                    'opacity-50 cursor-not-allowed',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {t(ENFORCEMENT_LABEL_KEYS[mode])}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-gray-500">
          {t(ENFORCEMENT_HINT_KEYS[outputEnforcement])}
        </p>
      </div>

      {/* 3. Output Schema (JSON Schema) — JSON format only */}
      {effectiveFormat === EvalOutputFormatENUM.JSON && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="block text-xs font-medium text-gray-700">
              {t('outputContract.schemaLabel')}
            </span>
            <button
              type="button"
              disabled={!canInfer}
              onClick={handleInfer}
              className="rounded border border-blue-300 bg-white px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-blue-500"
            >
              {t('outputContract.inferButton')}
            </button>
          </div>
          {(outputEnforcement !== EvalOutputEnforcementENUM.NONE ||
            (outputSchema !== null && outputSchema !== undefined)) && (
            <div role="group" aria-label={t('outputContract.schemaLabel')}>
              <Controller
                name="outputSchema"
                control={control}
                render={({ field }) => (
                  <OutputSchemaEditor
                    value={field.value}
                    onChange={(value) => field.onChange({ target: { value } })}
                    disabled={disabled}
                  />
                )}
              />
            </div>
          )}
          <p className="text-xs text-gray-500">
            {t('outputContract.schemaHint')}
          </p>
          <FieldError message={translateFieldError(t, schemaErrorMessage)} />
        </div>
      )}

      {/* 4. Sample Output / Template */}
      <div className="space-y-1">
        <label
          htmlFor="outputSample"
          className="block text-xs font-medium text-gray-700"
        >
          {t('outputContract.sampleLabel')}
        </label>
        <textarea
          id="outputSample"
          rows={4}
          disabled={disabled}
          placeholder={samplePlaceholder}
          className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
          {...register('outputSample')}
        />
        <p className="text-xs text-gray-500">
          {t('outputContract.sampleHint')}
        </p>
        <FieldError
          message={translateFieldError(t, errors.outputSample?.message)}
        />
      </div>
    </section>
  );
}

function OutputSchemaEditor({
  value,
  onChange,
  disabled,
}: {
  value: unknown;
  onChange: (v: unknown) => void;
  disabled?: boolean;
}) {
  const toEditorString = (v: unknown): string =>
    v === null || v === undefined
      ? ''
      : v instanceof InvalidJson
        ? v.text
        : JSON.stringify(v, null, 2);
  const toSignature = (v: unknown): string =>
    v === null || v === undefined
      ? ''
      : v instanceof InvalidJson
        ? `x:${v.text}`
        : `j:${JSON.stringify(v)}`;
  const [rawText, setRawText] = useState(() => toEditorString(value));
  const [lastSyncSig, setLastSyncSig] = useState(() => toSignature(value));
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
        let next: unknown = null;
        if (v.trim()) {
          try {
            next = JSON.parse(v);
          } catch {
            next = new InvalidJson(v);
          }
        }
        setLastSyncSig(toSignature(next));
        onChange(next);
      }}
      height="180px"
      readOnly={disabled}
    />
  );
}
