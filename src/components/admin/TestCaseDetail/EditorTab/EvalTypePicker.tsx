import React from 'react';
import { EvalTypeENUM } from '@kineticflux/shared-dto/dist/shared/enums/eval-type.enum';

const STRINGS = {
  evalTypeLabel: 'Eval type',
  labels: {
    [EvalTypeENUM.JSON_EXACT]: 'JSON Exact',
    [EvalTypeENUM.JSON_SCHEMA_ONLY]: 'Schema Only',
    [EvalTypeENUM.JSON_REQUIRED_EXACT]: 'Required Exact',
    [EvalTypeENUM.JSON_REQUIRED_CLOSE]: 'Required Close',
    [EvalTypeENUM.JSON_EXACT_SHAPE_CLOSE]: 'Exact Shape Close',
    [EvalTypeENUM.AGENT]: 'Agent',
  } as Record<EvalTypeENUM, string>,
  descriptions: {
    [EvalTypeENUM.JSON_EXACT]: 'Deep-equal comparison, no extras or missing',
    [EvalTypeENUM.JSON_SCHEMA_ONLY]: 'Key-set equality (recursive), no extras',
    [EvalTypeENUM.JSON_REQUIRED_EXACT]: 'Required keys with exact values, extras allowed',
    [EvalTypeENUM.JSON_REQUIRED_CLOSE]: 'Required keys present + judge compares values',
    [EvalTypeENUM.JSON_EXACT_SHAPE_CLOSE]: 'Shape matches + judge compares values',
    [EvalTypeENUM.AGENT]: 'Judge evaluates output against eval prompt',
  } as Record<EvalTypeENUM, string>,
};

const EVAL_TYPES: EvalTypeENUM[] = [
  EvalTypeENUM.JSON_EXACT,
  EvalTypeENUM.JSON_SCHEMA_ONLY,
  EvalTypeENUM.JSON_REQUIRED_EXACT,
  EvalTypeENUM.JSON_REQUIRED_CLOSE,
  EvalTypeENUM.JSON_EXACT_SHAPE_CLOSE,
  EvalTypeENUM.AGENT,
];

export interface EvalTypePickerProps {
  value: EvalTypeENUM;
  onChange: (value: EvalTypeENUM) => void;
  disabled?: boolean;
}

export function EvalTypePicker({ value, onChange, disabled = false }: EvalTypePickerProps) {
  return (
    <div role="radiogroup" aria-label={STRINGS.evalTypeLabel} className="flex flex-wrap gap-2">
      {EVAL_TYPES.map((type) => {
        const isSelected = value === type;
        return (
          <button
            key={type}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-label={`${STRINGS.labels[type]}: ${STRINGS.descriptions[type]}`}
            disabled={disabled}
            onClick={() => onChange(type)}
            className={[
              'px-3 py-1.5 rounded-full text-sm font-medium border transition-colors',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500',
              isSelected
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400 hover:text-blue-600',
              disabled && 'opacity-50 cursor-not-allowed',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {STRINGS.labels[type]}
          </button>
        );
      })}
    </div>
  );
}
