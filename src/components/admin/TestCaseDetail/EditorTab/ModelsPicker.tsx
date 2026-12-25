import type React from 'react';
import { useState, useRef, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { EvalProviderENUM } from '@redbricksoftware/eval-svc-sdk/types';
import type { ModelSelectionDTO } from '@redbricksoftware/eval-svc-sdk/types';
import { useCatalogModels, useRefreshOllamaModels } from '../../../../hooks/useCatalogModels';
import { EVAL_SVC_I18N_NS } from '../../../../i18n';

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
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  const { data: catalog, isLoading, isError, refetch } = useCatalogModels();
  const refreshOllama = useRefreshOllamaModels();
  const [open, setOpen] = useState(false);
  const [menuLayout, setMenuLayout] = useState<{ placement: 'bottom' | 'top'; maxHeight: number }>({
    placement: 'bottom',
    maxHeight: 320,
  });
  const dropdownRef = useRef<HTMLDivElement>(null);
  // Ref to the trigger button so Escape-to-close can return focus to it
  // (mirrors the focus-restoration in TestCaseDetailPage's tablist).
  const triggerRef = useRef<HTMLButtonElement>(null);
  const providerLabelOf = (provider: string) =>
    t(`modelsPicker.providerLabels.${provider}`, { defaultValue: provider });

  const computeMenuLayout = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const VIEWPORT_MARGIN = 16;
    const MAX_HEIGHT = 320;
    const MIN_HEIGHT = 120;
    const spaceBelow = Math.max(0, window.innerHeight - rect.bottom - VIEWPORT_MARGIN);
    const spaceAbove = Math.max(0, rect.top - VIEWPORT_MARGIN);
    const placement: 'bottom' | 'top' = spaceBelow < 240 && spaceAbove > spaceBelow ? 'top' : 'bottom';
    const available = placement === 'top' ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, Math.floor(available)));
    setMenuLayout({ placement, maxHeight });
  }, []);

  useEffect(() => {
    if (!open) return;
    computeMenuLayout();
    const handleReposition = () => computeMenuLayout();
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, computeMenuLayout]);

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

  // Escape-to-close: while the dropdown is open, Escape (anywhere within the
  // dropdown container — trigger button or listbox) closes it and moves focus
  // back to the trigger button so keyboard users aren't stranded on a
  // now-removed element. Arrow-key option navigation is out of scope here.
  const handleDropdownKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (open && e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    }
  };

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
        {t('modelsPicker.label')}{' '}
        <span className="text-red-500" aria-hidden="true">
          {t('modelsPicker.required')}
        </span>
      </label>

      {/* Selected model chips */}
      <div className="flex flex-wrap gap-2 min-h-[2rem]">
        {value.map(({ provider, modelId }) => (
          <span
            key={`${provider}/${modelId}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 text-blue-800 text-xs font-medium px-3 py-1"
          >
            <span className="text-blue-500 text-xs">{providerLabelOf(provider)}</span>
            <span>/</span>
            <span>{modelId}</span>
            {!disabled && (
              <button
                type="button"
                onClick={() => handleRemove(provider, modelId)}
                aria-label={t('modelsPicker.removeModelAria', { provider, modelId })}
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
        <div className="relative inline-block" ref={dropdownRef} onKeyDown={handleDropdownKeyDown}>
          <button
            ref={triggerRef}
            type="button"
            onClick={() => {
              if (!open) computeMenuLayout();
              setOpen((o) => !o);
            }}
            aria-haspopup="listbox"
            aria-expanded={open}
            className="inline-flex items-center gap-1 rounded-md border border-dashed border-gray-400 px-3 py-1.5 text-sm text-gray-600 hover:border-blue-400 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-blue-500"
          >
            {t('modelsPicker.addModel')}
          </button>

          {open && (
            <div
              role="listbox"
              aria-label={t('modelsPicker.selectModelAria')}
              style={{ maxHeight: `${menuLayout.maxHeight}px` }}
              className={[
                'absolute left-0 z-50 w-72 overflow-y-auto rounded-md border border-gray-200 bg-white shadow-lg',
                menuLayout.placement === 'top' ? 'bottom-full mb-1' : 'top-full mt-1',
              ].join(' ')}
            >
              {isLoading && (
                <div className="px-3 py-2 text-sm text-gray-400">{t('modelsPicker.loading')}</div>
              )}
              {!isLoading && isError && (
                <div className="flex items-center justify-between gap-2 px-3 py-2" role="alert">
                  <span className="text-sm text-red-600">{t('modelsPicker.catalogError')}</span>
                  <button
                    type="button"
                    onClick={() => refetch()}
                    className="flex-shrink-0 rounded border border-red-300 px-2 py-0.5 text-xs text-red-600 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-500"
                  >
                    {t('modelsPicker.retry')}
                  </button>
                </div>
              )}
              {!isLoading && !isError && !catalog?.providers?.length && (
                <div className="px-3 py-2 text-sm text-gray-400">{t('modelsPicker.noModels')}</div>
              )}
              {catalog?.providers?.map((providerEntry) => {
                const providerLabel = providerLabelOf(providerEntry.provider);
                const isConfigured = providerEntry.configured;

                return (
                  <div key={providerEntry.provider}>
                    <div
                      className={[
                        'flex items-center justify-between gap-2 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider',
                        isConfigured ? 'text-gray-500 bg-gray-50' : 'text-gray-300 bg-gray-50',
                      ].join(' ')}
                    >
                      <span>
                        {providerLabel}
                        {!isConfigured && (
                          <span className="ml-1 normal-case font-normal tracking-normal text-gray-300">
                            — {t('modelsPicker.unconfigured')}
                          </span>
                        )}
                      </span>
                      {providerEntry.provider === EvalProviderENUM.OLLAMA && isConfigured && (
                        <button
                          type="button"
                          onClick={() => refreshOllama.mutate()}
                          disabled={refreshOllama.isPending}
                          aria-label={t('modelsPicker.refreshOllamaAria')}
                          className="normal-case font-normal tracking-normal text-blue-600 hover:text-blue-800 disabled:opacity-50 cursor-pointer focus-visible:outline-1 focus-visible:outline-blue-500"
                        >
                          ↻{' '}
                          {refreshOllama.isPending
                            ? t('modelsPicker.refreshingOllama')
                            : t('modelsPicker.refreshOllama')}
                        </button>
                      )}
                    </div>
                    {providerEntry.provider === EvalProviderENUM.OLLAMA &&
                      isConfigured &&
                      providerEntry.models.length === 0 && (
                        <div className="px-4 py-2 text-xs text-gray-400">
                          {t('modelsPicker.noOllamaModels')}
                        </div>
                      )}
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
                          title={!isConfigured ? t('modelsPicker.unconfigured') : undefined}
                          className={[
                            'w-full text-left px-4 py-2 text-sm',
                            isDisabled
                              ? 'text-gray-300 cursor-not-allowed'
                              : 'text-gray-700 hover:bg-blue-50 hover:text-blue-700 cursor-pointer',
                          ].join(' ')}
                        >
                          {model.label || model.modelId}
                          {alreadySelected && (
                            <span className="ml-2 text-blue-400 text-xs">{t('modelsPicker.addedTag')}</span>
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
          {t('modelsPicker.catalogError')}{' '}
          <button
            type="button"
            onClick={() => refetch()}
            className="underline hover:no-underline focus-visible:outline-1 focus-visible:outline-red-500"
          >
            {t('modelsPicker.retry')}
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
