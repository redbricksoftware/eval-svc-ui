import React from 'react';
import type { ModelSelectionDTO } from '@kineticflux/shared-dto/dist/eval/model-selection.dto';

const STRINGS = {
  overflowLabel: (n: number) => `+${n}`,
};

export interface ModelsChipsProps {
  models: ModelSelectionDTO[];
  maxVisible?: number;
}

export function ModelsChips({ models, maxVisible = 2 }: ModelsChipsProps) {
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
          {STRINGS.overflowLabel(overflow)}
        </span>
      )}
    </span>
  );
}
