import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { EvalTypeENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-type.enum';
import { EVAL_SVC_I18N_NS } from '../../../../i18n';

const EVAL_TYPES: EvalTypeENUM[] = [
  EvalTypeENUM.JSON_EXACT,
  EvalTypeENUM.JSON_SCHEMA_ONLY,
  EvalTypeENUM.JSON_REQUIRED_EXACT,
  EvalTypeENUM.JSON_REQUIRED_CLOSE,
  EvalTypeENUM.JSON_EXACT_SHAPE_CLOSE,
  EvalTypeENUM.RUBRIC,
  EvalTypeENUM.TEXT_CLOSE,
];

export interface EvalTypePickerProps {
  value: EvalTypeENUM;
  onChange: (value: EvalTypeENUM) => void;
  disabled?: boolean;
}

export function EvalTypePicker({ value, onChange, disabled = false }: EvalTypePickerProps) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);

  // Roving-tabindex refs so arrow-key navigation can move focus to the
  // newly-selected radio. Mirrors TestCaseDetailPage's tablist `tabRefs`.
  const radioRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // The radiogroup is ONE tab stop: the selected radio is tabIndex 0, the rest
  // are -1. If the current value isn't in the list (shouldn't happen), fall back
  // to making the first radio the tab stop so the group is always reachable.
  const selectedIdx = EVAL_TYPES.indexOf(value);
  const tabStopIdx = selectedIdx === -1 ? 0 : selectedIdx;

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (disabled) return;

    const currentIdx = selectedIdx === -1 ? 0 : selectedIdx;
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIdx = currentIdx < EVAL_TYPES.length - 1 ? currentIdx + 1 : 0;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIdx = currentIdx > 0 ? currentIdx - 1 : EVAL_TYPES.length - 1;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = EVAL_TYPES.length - 1;
    }

    if (nextIdx !== null) {
      e.preventDefault();
      const nextType = EVAL_TYPES[nextIdx];
      onChange(nextType);
      radioRefs.current[nextType]?.focus();
    }
  }

  return (
    <div
      role="radiogroup"
      aria-label={t('evalTypePicker.evalTypeLabel')}
      className="flex flex-wrap gap-2"
      onKeyDown={handleKeyDown}
    >
      {EVAL_TYPES.map((type, idx) => {
        const isSelected = value === type;
        const label = t(`evalTypePicker.labels.${type}`);
        const description = t(`evalTypePicker.descriptions.${type}`);
        return (
          <button
            key={type}
            ref={(el) => {
              radioRefs.current[type] = el;
            }}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-label={t('evalTypePicker.optionAria', { label, description })}
            tabIndex={idx === tabStopIdx ? 0 : -1}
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
            {label}
          </button>
        );
      })}
    </div>
  );
}
