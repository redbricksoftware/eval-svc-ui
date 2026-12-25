import { useState } from 'react';
import {
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormSetValue,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import {
  EvalProviderENUM,
  type EvalTypeENUM,
} from '@redbricksoftware/eval-svc-sdk/types';
import { useCatalogModels } from '../../../../hooks/useCatalogModels';
import { useEvalSettings } from '../../../../hooks/useEvalSettings';
import { FieldError } from '../../../shared/FieldError';
import { translateFieldError } from '../../../shared/translateFieldError';
import { EVAL_SVC_I18N_NS } from '../../../../i18n';
import {
  evalTypeIsProgrammaticOnly,
  type TestCaseEditForm,
} from './test-case-zod-schema';

const PROVIDERS: { value: EvalProviderENUM; labelKey: string }[] = [
  { value: EvalProviderENUM.ANTHROPIC, labelKey: 'settings.providers.anthropic' },
  { value: EvalProviderENUM.OPENAI, labelKey: 'settings.providers.openai' },
  { value: EvalProviderENUM.GEMINI, labelKey: 'settings.providers.gemini' },
  { value: EvalProviderENUM.OLLAMA, labelKey: 'settings.providers.ollamaLocal' },
];

const CUSTOM_MODEL_SENTINEL = '__custom__';

export interface AdvancedJudgeSectionProps {
  control: Control<TestCaseEditForm>;
  setValue: UseFormSetValue<TestCaseEditForm>;
  errors: FieldErrors<TestCaseEditForm>;
  evalType: EvalTypeENUM;
  disabled?: boolean;
}

export function AdvancedJudgeSection({
  control,
  setValue,
  errors,
  evalType,
  disabled = false,
}: AdvancedJudgeSectionProps) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  const { data: settings } = useEvalSettings();
  const { data: catalog } = useCatalogModels();

  const judgeModelProvider = useWatch({ control, name: 'judgeModelProvider' });
  const judgeModelId = useWatch({ control, name: 'judgeModelId' });

  const hasOverride =
    (judgeModelProvider !== null && judgeModelProvider !== undefined) ||
    Boolean(judgeModelId && judgeModelId.trim().length > 0);

  const [expanded, setExpanded] = useState(hasOverride);
  const [sawOverride, setSawOverride] = useState(hasOverride);
  const [useCustomModel, setUseCustomModel] = useState(false);

  // Auto-expand when hydration brings in an existing judge override.
  if (hasOverride && !sawOverride) {
    setSawOverride(true);
    setExpanded(true);
  } else if (!hasOverride && sawOverride) {
    setSawOverride(false);
  }

  const activeProvider =
    judgeModelProvider ??
    settings?.judgeModelProvider ??
    EvalProviderENUM.ANTHROPIC;
  const activeModelId = judgeModelId ?? '';

  const providerModels =
    catalog?.providers.find((p) => p.provider === activeProvider)?.models ?? [];
  const showModelDropdown = providerModels.length > 0 && !useCustomModel;
  const modelInList = providerModels.some((m) => m.modelId === activeModelId);

  const handleToggleOverride = (checked: boolean) => {
    if (!checked) {
      setUseCustomModel(false);
      setValue('judgeModelProvider', null, {
        shouldValidate: true,
        shouldDirty: true,
      });
      setValue('judgeModelId', null, {
        shouldValidate: true,
        shouldDirty: true,
      });
      return;
    }

    const defaultProvider =
      settings?.judgeModelProvider ?? EvalProviderENUM.ANTHROPIC;
    const defaultProviderModels =
      catalog?.providers.find((p) => p.provider === defaultProvider)?.models ??
      [];
    const initialModel =
      settings?.judgeModelId || defaultProviderModels[0]?.modelId || '';

    setUseCustomModel(false);
    setValue('judgeModelProvider', defaultProvider, {
      shouldValidate: true,
      shouldDirty: true,
    });
    setValue('judgeModelId', initialModel, {
      shouldValidate: true,
      shouldDirty: true,
    });
  };

  const handleProviderChange = (nextProvider: EvalProviderENUM) => {
    setUseCustomModel(false);
    setValue('judgeModelProvider', nextProvider, {
      shouldValidate: true,
      shouldDirty: true,
    });
    const nextModels =
      catalog?.providers.find((p) => p.provider === nextProvider)?.models ?? [];
    if (
      nextModels.length > 0 &&
      !nextModels.some((m) => m.modelId === activeModelId)
    ) {
      setValue('judgeModelId', nextModels[0].modelId, {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
  };

  const defaultJudgeSummary = settings
    ? t('editor.advanced.useDefaultWithModel', {
        provider: settings.judgeModelProvider,
        modelId: settings.judgeModelId,
      })
    : t('editor.advanced.useDefault');

  return (
    <section className="rounded-md border border-gray-200 bg-gray-50/50">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-500"
      >
        <span className="flex items-center gap-2">
          <span>{expanded ? '▾' : '▸'}</span>
          <span>{t('editor.advanced.heading')}</span>
          {hasOverride && judgeModelProvider && judgeModelId && (
            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-normal text-blue-700">
              {judgeModelProvider} / {judgeModelId}
            </span>
          )}
        </span>
      </button>

      {expanded && (
        <div className="space-y-4 border-t border-gray-200 px-4 py-4">
          <div className="space-y-2">
            <span className="block text-xs font-medium text-gray-700">
              {t('editor.advanced.judgeOverrideLabel')}
            </span>
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={hasOverride}
                disabled={disabled}
                onChange={(e) => handleToggleOverride(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span>{t('editor.advanced.useOverride')}</span>
            </label>
            {!hasOverride && (
              <p className="text-xs text-gray-500">{defaultJudgeSummary}</p>
            )}
            {evalTypeIsProgrammaticOnly(evalType) && (
              <p className="text-xs text-gray-500">
                {t('editor.advanced.programmaticNote')}
              </p>
            )}
          </div>

          {hasOverride && (
            <div className="space-y-3">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-gray-600">
                  {t('settings.judgeProviderLabel')}
                </span>
                <select
                  value={activeProvider}
                  disabled={disabled}
                  onChange={(e) =>
                    handleProviderChange(e.target.value as EvalProviderENUM)
                  }
                  className="block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-500"
                >
                  {PROVIDERS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {t(p.labelKey)}
                    </option>
                  ))}
                </select>
                <FieldError
                  message={translateFieldError(
                    t,
                    errors.judgeModelProvider?.message,
                  )}
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-gray-600">
                  {t('settings.judgeModelLabel')}
                </span>
                {showModelDropdown ? (
                  <select
                    value={activeModelId}
                    disabled={disabled}
                    onChange={(e) => {
                      if (e.target.value === CUSTOM_MODEL_SENTINEL) {
                        setUseCustomModel(true);
                      } else {
                        setValue('judgeModelId', e.target.value, {
                          shouldValidate: true,
                          shouldDirty: true,
                        });
                      }
                    }}
                    className="block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-mono focus-visible:outline-2 focus-visible:outline-blue-500"
                  >
                    {activeModelId && !modelInList && (
                      <option value={activeModelId}>{activeModelId}</option>
                    )}
                    {providerModels.map((m) => (
                      <option key={m.modelId} value={m.modelId}>
                        {m.label && m.label !== m.modelId
                          ? `${m.label} (${m.modelId})`
                          : m.modelId}
                      </option>
                    ))}
                    <option value={CUSTOM_MODEL_SENTINEL}>
                      {t('settings.judgeModelCustomOption')}
                    </option>
                  </select>
                ) : (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={activeModelId}
                      disabled={disabled}
                      onChange={(e) =>
                        setValue('judgeModelId', e.target.value, {
                          shouldValidate: true,
                          shouldDirty: true,
                        })
                      }
                      placeholder={t('settings.judgeModelPlaceholder')}
                      className="block flex-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-mono focus-visible:outline-2 focus-visible:outline-blue-500"
                    />
                    {providerModels.length > 0 && (
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          setUseCustomModel(false);
                          if (!activeModelId.trim()) {
                            setValue('judgeModelId', providerModels[0].modelId, {
                              shouldValidate: true,
                              shouldDirty: true,
                            });
                          }
                        }}
                        className="cursor-pointer whitespace-nowrap rounded border border-gray-300 bg-white px-3 py-2 text-xs text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-500"
                      >
                        {t('settings.judgeModelUseDropdown')}
                      </button>
                    )}
                  </div>
                )}
                <FieldError
                  message={translateFieldError(t, errors.judgeModelId?.message)}
                />
              </label>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
