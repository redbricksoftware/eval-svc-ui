import React, { useState } from 'react';
import type { UseFormRegister } from 'react-hook-form';
import { JsonEditor } from '../../../shared/JsonEditor';
import type { TestCaseEditForm } from './test-case-zod-schema';

const STRINGS = {
  label: 'Input Data',
  toggleText: 'Text',
  toggleJson: 'JSON',
  placeholder: 'Enter the input payload the model will receive…',
};

export interface InputDataFieldProps {
  register: UseFormRegister<TestCaseEditForm>;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export function InputDataField({ register, value, onChange, disabled }: InputDataFieldProps) {
  const [mode, setMode] = useState<'text' | 'json'>('text');

  // Register the field with react-hook-form but override onChange/value
  // since we manage this field outside useForm's direct control for the toggle
  const { ref, ...registerRest } = register('inputData');

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <label htmlFor="inputData" className="block text-sm font-medium text-gray-700">
          {STRINGS.label}
        </label>
        <div
          role="group"
          aria-label="Input data format"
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
            {STRINGS.toggleText}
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
            {STRINGS.toggleJson}
          </button>
        </div>
      </div>

      {mode === 'json' ? (
        <JsonEditor
          value={value}
          onChange={onChange}
          height="160px"
          readOnly={disabled}
        />
      ) : (
        <textarea
          id="inputData"
          rows={6}
          disabled={disabled}
          placeholder={STRINGS.placeholder}
          value={value}
          ref={ref}
          {...registerRest}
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
    </div>
  );
}
