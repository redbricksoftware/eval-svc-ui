import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ModelSelectionDTO } from '@kineticflux/shared-dto/eval/model-selection.dto';
import { EVAL_SVC_I18N_NS } from '../../../i18n';

export interface ModelsChipsProps {
  models: ModelSelectionDTO[];
  maxVisible?: number;
}

export function ModelsChips({ models, maxVisible = 2 }: ModelsChipsProps) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  const visible = models.slice(0, maxVisible);
  const overflow = models.length - visible.length;

  return (
    <span className="flex flex-wrap gap-1 items-center">
      {visible.map((m, i) => (
        <span
          key={`${m.provider}:${m.modelId}:${i}`}
          className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700"
          title={`${m.provider} / ${m.modelId}`}
        >
          {m.provider.toLowerCase()} / {m.modelId}
        </span>
      ))}
      {overflow > 0 && (
        <span className="inline-flex items-center rounded-full bg-gray-200 px-2 py-0.5 text-xs font-medium text-gray-600">
          {t('modelsChips.overflowLabel', { n: overflow })}
        </span>
      )}
    </span>
  );
}
