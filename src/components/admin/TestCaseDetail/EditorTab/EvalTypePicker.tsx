import { useTranslation } from 'react-i18next';
import { EvalTypeENUM } from '@kineticflux/shared-dto/enums/eval-type.enum';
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
  return (
    <div role="radiogroup" aria-label={t('evalTypePicker.evalTypeLabel')} className="flex flex-wrap gap-2">
      {EVAL_TYPES.map((type) => {
        const isSelected = value === type;
        const label = t(`evalTypePicker.labels.${type}`);
        const description = t(`evalTypePicker.descriptions.${type}`);
        return (
          <button
            key={type}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-label={t('evalTypePicker.optionAria', { label, description })}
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
