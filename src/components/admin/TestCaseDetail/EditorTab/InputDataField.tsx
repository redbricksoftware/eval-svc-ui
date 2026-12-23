import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { JsonEditor } from '../../../shared/JsonEditor';
import { FieldError } from '../../../shared/FieldError';
import { EVAL_SVC_I18N_NS } from '../../../../i18n';

export interface InputDataFieldProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
}

export function InputDataField({ value, onChange, error, disabled }: InputDataFieldProps) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  const [mode, setMode] = useState<'text' | 'json'>('text');

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <label htmlFor="inputData" className="block text-sm font-medium text-gray-700">
          {t('inputData.label')}
        </label>
        <div
          role="group"
          aria-label={t('inputData.formatGroupAria')}
          className="inline-flex rounded-md border border-gray-300 overflow-hidden text-xs"
        >
          <button
            type="button"
            aria-pressed={mode === 'text'}
            onClick={() => setMode('text')}
            className={[
              'px-2 py-0.5 font-medium transition-colors',
              mode === 'text'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-600 hover:bg-gray-50',
            ].join(' ')}
          >
            {t('inputData.toggleText')}
          </button>
          <button
            type="button"
            aria-pressed={mode === 'json'}
            onClick={() => setMode('json')}
            className={[
              'px-2 py-0.5 font-medium transition-colors',
              mode === 'json'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-600 hover:bg-gray-50',
            ].join(' ')}
          >
            {t('inputData.toggleJson')}
          </button>
        </div>
      </div>

      {mode === 'json' ? (
        // The text-mode <textarea> carries the htmlFor="inputData" label; in JSON
        // mode that element isn't rendered, so the CodeMirror control would be
        // unlabeled. JsonEditor doesn't forward arbitrary DOM props, so label the
        // editor via a wrapping group instead (N9).
        <div role="group" aria-label={t('inputData.label')}>
          <JsonEditor
            value={value}
            onChange={onChange}
            height="160px"
            readOnly={disabled}
          />
        </div>
      ) : (
        <textarea
          id="inputData"
          rows={6}
          aria-invalid={Boolean(error)}
          disabled={disabled}
          placeholder={t('inputData.placeholder')}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={[
            'w-full rounded-md border border-gray-300 px-3 py-2 text-sm',
            'focus:outline-none focus:ring-2 focus:ring-blue-500',
            disabled && 'bg-gray-50 opacity-60 cursor-not-allowed',
          ]
            .filter(Boolean)
            .join(' ')}
        />
      )}
      <FieldError message={error} />
    </div>
  );
}
