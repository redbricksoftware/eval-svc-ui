import React, { useState, useRef, useEffect } from 'react';
import type { EvalProviderENUM } from '@kineticflux/shared-dto/dist/shared/enums/eval-provider.enum';
import type { ModelSelectionDTO } from '@kineticflux/shared-dto/dist/eval/model-selection.dto';
import { useCatalogModels } from '../../../../hooks/useCatalogModels';

const STRINGS = {
  label: 'Models',
  required: '*',
  addModel: '+ Add model',
  removeModel: 'Remove',
  noModels: 'No models available',
  unconfigured: 'API key not configured',
  loading: 'Loading models…',
  catalogError: "Couldn't load model catalog",
  retry: 'Retry',
  providerLabels: {
    ANTHROPIC: 'Anthropic',
    OPENAI: 'OpenAI',
    GEMINI: 'Gemini',
    OLLAMA: 'Ollama',
  } as Record<string, string>,
  emptyError: 'At least one model is required',
};

export interface ModelsPickerProps {
  value: ModelSelectionDTO[];
  onChange: (models: ModelSelectionDTO[]) => void;
  error?: string;
  disabled?: boolean;
}

function isModelSelected(
  models: ModelSelectionDTO[],
  provider: EvalProviderENUM,
  modelId: string,
): boolean {
  return models.some((m) => m.provider === provider && m.modelId === modelId);
}

export function ModelsPicker({ value, onChange, error, disabled }: ModelsPickerProps) {
  const { data: catalog, isLoading, isError, refetch } = useCatalogModels();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const handleRemove = (provider: EvalProviderENUM, modelId: string) => {
    onChange(value.filter((m) => !(m.provider === provider && m.modelId === modelId)));
  };

  const handleAdd = (provider: EvalProviderENUM, modelId: string) => {
    if (!isModelSelected(value, provider, modelId)) {
      onChange([...value, { provider, modelId }]);
    }
    setOpen(false);
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">
        {STRINGS.label}{' '}
        <span className="text-red-500" aria-hidden="true">
          {STRINGS.required}
        </span>
      </label>

      {/* Selected model chips */}
      <div className="flex flex-wrap gap-2 min-h-[2rem]">
        {value.map(({ provider, modelId }) => (
          <span
            key={`${provider}/${modelId}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 text-blue-800 text-xs font-medium px-3 py-1"
          >
            <span className="text-blue-500 text-xs">{STRINGS.providerLabels[provider] ?? provider}</span>
            <span>/</span>
            <span>{modelId}</span>
            {!disabled && (
              <button
                type="button"
                onClick={() => handleRemove(provider, modelId)}
                aria-label={`${STRINGS.removeModel} ${provider}/${modelId}`}
                className="ml-0.5 text-blue-400 hover:text-blue-700 focus-visible:outline-1 focus-visible:outline-blue-500 rounded-full"
              >
                ×
              </button>
            )}
          </span>
        ))}
      </div>

      {/* Add model dropdown */}
      {!disabled && (
        <div className="relative inline-block" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-haspopup="listbox"
            aria-expanded={open}
            className="inline-flex items-center gap-1 rounded-md border border-dashed border-gray-400 px-3 py-1.5 text-sm text-gray-600 hover:border-blue-400 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-blue-500"
          >
            {STRINGS.addModel}
          </button>

          {open && (
            <div
              role="listbox"
              aria-label="Select model"
              className="absolute left-0 top-full mt-1 z-50 w-72 max-h-80 overflow-y-auto rounded-md border border-gray-200 bg-white shadow-lg"
            >
              {isLoading && (
                <div className="px-3 py-2 text-sm text-gray-400">{STRINGS.loading}</div>
              )}
              {!isLoading && isError && (
                <div className="flex items-center justify-between gap-2 px-3 py-2" role="alert">
                  <span className="text-sm text-red-600">{STRINGS.catalogError}</span>
                  <button
                    type="button"
                    onClick={() => refetch()}
                    className="flex-shrink-0 rounded border border-red-300 px-2 py-0.5 text-xs text-red-600 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-500"
                  >
                    {STRINGS.retry}
                  </button>
                </div>
              )}
              {!isLoading && !isError && !catalog?.providers?.length && (
                <div className="px-3 py-2 text-sm text-gray-400">{STRINGS.noModels}</div>
              )}
              {catalog?.providers?.map((providerEntry) => {
                const providerLabel =
                  STRINGS.providerLabels[providerEntry.provider] ?? providerEntry.provider;
                const isConfigured = providerEntry.configured;

                return (
                  <div key={providerEntry.provider}>
                    <div
                      className={[
                        'px-3 py-1.5 text-xs font-semibold uppercase tracking-wider',
                        isConfigured ? 'text-gray-500 bg-gray-50' : 'text-gray-300 bg-gray-50',
                      ].join(' ')}
                    >
                      {providerLabel}
                      {!isConfigured && (
                        <span className="ml-1 normal-case font-normal tracking-normal text-gray-300">
                          — {STRINGS.unconfigured}
                        </span>
                      )}
                    </div>
                    {providerEntry.models.map((model) => {
                      const alreadySelected = isModelSelected(value, providerEntry.provider, model.modelId);
                      const isDisabled = !isConfigured || alreadySelected;

                      return (
                        <button
                          key={model.modelId}
                          type="button"
                          role="option"
                          aria-selected={alreadySelected}
                          aria-disabled={isDisabled}
                          disabled={isDisabled}
                          onClick={() => handleAdd(providerEntry.provider, model.modelId)}
                          title={!isConfigured ? STRINGS.unconfigured : undefined}
                          className={[
                            'w-full text-left px-4 py-2 text-sm',
                            isDisabled
                              ? 'text-gray-300 cursor-not-allowed'
                              : 'text-gray-700 hover:bg-blue-50 hover:text-blue-700 cursor-pointer',
                          ].join(' ')}
                        >
                          {model.label || model.modelId}
                          {alreadySelected && (
                            <span className="ml-2 text-blue-400 text-xs">✓ added</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {isError && !open && (
        <p className="text-xs text-red-500" role="alert">
          {STRINGS.catalogError}{' '}
          <button
            type="button"
            onClick={() => refetch()}
            className="underline hover:no-underline focus-visible:outline-1 focus-visible:outline-red-500"
          >
            {STRINGS.retry}
          </button>
        </p>
      )}

      {error && (
        <p className="text-xs text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
