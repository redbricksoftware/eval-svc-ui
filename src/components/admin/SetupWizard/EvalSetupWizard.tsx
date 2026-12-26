import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import {
  EvalProviderENUM,
  EvalTypeENUM,
  type CreateTestCaseDTO,
  type ModelSelectionDTO,
  type UpdateEvalSettingsDTO,
} from '@redbricksoftware/eval-svc-sdk/types';
import {
  useEvalSettings,
  useTestProviderKey,
  useUpdateEvalSettings,
} from '../../../hooks/useEvalSettings';
import { useCatalogModels } from '../../../hooks/useCatalogModels';
import { useCreateTestCase } from '../../../hooks/useCreateTestCase';
import { useRerunRun } from '../../../hooks/useRerunRun';
import { parseEvalSvcError } from '../../../errors/parseEvalSvcError';
import { EVAL_SVC_I18N_NS } from '../../../i18n';

export interface EvalSetupWizardProps {
  /** Base path where EvalAdminConsole is mounted (e.g. "/admin/eval"). */
  basePath?: string;
}

type WizardStep = 1 | 2 | 3;
type QuickTemplate = 'exact' | 'rubric' | 'schema';

interface ProviderStatus {
  provider: EvalProviderENUM;
  labelKey: string;
  hasKey: boolean;
}

const TEMPLATES: Record<
  QuickTemplate,
  {
    evalType: EvalTypeENUM;
    name: string;
    systemPrompt: string;
    userPrompt: string;
    evalPrompt: string;
    expectedJson: string;
  }
> = {
  exact: {
    evalType: EvalTypeENUM.JSON_EXACT,
    name: 'onboarding-json-exact',
    systemPrompt: 'Return ONLY a valid JSON object matching the requested fields.',
    userPrompt: 'Extract the customer name and priority from: "Acme Corp requests urgent help."',
    evalPrompt: '',
    expectedJson: JSON.stringify({ customer: 'Acme Corp', priority: 'urgent' }, null, 2),
  },
  rubric: {
    evalType: EvalTypeENUM.RUBRIC,
    name: 'onboarding-quality-rubric',
    systemPrompt: 'You are a concise, helpful customer support assistant.',
    userPrompt: 'Politely explain how to reset a password in 3 short steps.',
    evalPrompt: 'Response must be polite, under 120 words, and list 3 clear sequential steps.',
    expectedJson: '',
  },
  schema: {
    evalType: EvalTypeENUM.JSON_SCHEMA_ONLY,
    name: 'onboarding-json-schema',
    systemPrompt: 'Return ONLY a valid JSON object summarizing the ticket.',
    userPrompt: 'Summarize: "Login fails with 500 after SSO redirect."',
    evalPrompt: '',
    expectedJson: JSON.stringify({ summary: 'string', severity: 'string' }, null, 2),
  },
};

function modelKey(m: ModelSelectionDTO): string {
  return `${m.provider}:${m.modelId}`;
}

export function EvalSetupWizard({ basePath = '' }: EvalSetupWizardProps) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  const navigate = useNavigate();
  const settings = useEvalSettings();
  const catalog = useCatalogModels();
  const updateSettings = useUpdateEvalSettings();
  const testProvider = useTestProviderKey();
  const createTestCase = useCreateTestCase();
  const runTestCase = useRerunRun();

  const [step, setStep] = useState<WizardStep>(1);
  const [stepError, setStepError] = useState<string | null>(null);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [isApplying, setIsApplying] = useState(false);

  // Step 1 — Provider keys & judge model
  const [synced, setSynced] = useState(false);
  const [judgeProvider, setJudgeProvider] = useState<EvalProviderENUM>(EvalProviderENUM.ANTHROPIC);
  const [judgeModelId, setJudgeModelId] = useState('');
  const [anthropicKey, setAnthropicKey] = useState('');
  const [openaiKey, setOpenaiKey] = useState('');
  const [geminiKey, setGeminiKey] = useState('');
  const [ollamaBaseUrl, setOllamaBaseUrl] = useState('');
  const [testMessages, setTestMessages] = useState<
    Partial<Record<EvalProviderENUM, { ok: boolean; text: string }>>
  >({});
  const [testingProvider, setTestingProvider] = useState<EvalProviderENUM | null>(null);

  // Step 2 — First eval & suite tag
  const [template, setTemplate] = useState<QuickTemplate>('rubric');
  const [suiteTag, setSuiteTag] = useState('smoke');
  const [evalName, setEvalName] = useState(TEMPLATES.rubric.name);
  const [systemPrompt, setSystemPrompt] = useState(TEMPLATES.rubric.systemPrompt);
  const [userPrompt, setUserPrompt] = useState(TEMPLATES.rubric.userPrompt);
  const [evalPrompt, setEvalPrompt] = useState(TEMPLATES.rubric.evalPrompt);
  const [expectedJson, setExpectedJson] = useState(TEMPLATES.rubric.expectedJson);
  const [selectedModels, setSelectedModels] = useState<ModelSelectionDTO[]>([]);

  if (settings.data && !synced) {
    setSynced(true);
    setJudgeProvider(settings.data.judgeModelProvider);
    setJudgeModelId(settings.data.judgeModelId);
    setOllamaBaseUrl(settings.data.ollamaBaseUrl ?? '');
  }

  const allModels = useMemo<ModelSelectionDTO[]>(() => {
    const out: ModelSelectionDTO[] = [];
    for (const group of catalog.data?.providers ?? []) {
      for (const m of group.models) {
        out.push({ provider: group.provider, modelId: m.modelId });
      }
    }
    return out;
  }, [catalog.data]);

  const judgeProviderModels = useMemo(
    () =>
      catalog.data?.providers.find((p) => p.provider === judgeProvider)?.models ?? [],
    [catalog.data, judgeProvider],
  );

  const providers = useMemo<ProviderStatus[]>(() => {
    const d = settings.data;
    return [
      {
        provider: EvalProviderENUM.ANTHROPIC,
        labelKey: 'settings.providers.anthropic',
        hasKey: Boolean(d?.hasAnthropicKey || anthropicKey.trim()),
      },
      {
        provider: EvalProviderENUM.OPENAI,
        labelKey: 'settings.providers.openai',
        hasKey: Boolean(d?.hasOpenaiKey || openaiKey.trim()),
      },
      {
        provider: EvalProviderENUM.GEMINI,
        labelKey: 'settings.providers.gemini',
        hasKey: Boolean(d?.hasGeminiKey || geminiKey.trim()),
      },
      {
        provider: EvalProviderENUM.OLLAMA,
        labelKey: 'settings.providers.ollamaLocal',
        hasKey: Boolean(d?.ollamaBaseUrl || ollamaBaseUrl.trim()),
      },
    ];
  }, [settings.data, anthropicKey, openaiKey, geminiKey, ollamaBaseUrl]);

  function buildSettingsPatch(): UpdateEvalSettingsDTO {
    const base = settings.data;
    const patch: UpdateEvalSettingsDTO = {};
    if (!base) return patch;
    if (judgeProvider !== base.judgeModelProvider) {
      patch.judgeModelProvider = judgeProvider;
    }
    const trimmedJudge = judgeModelId.trim();
    if (trimmedJudge && trimmedJudge !== base.judgeModelId) {
      patch.judgeModelId = trimmedJudge;
    }
    if (anthropicKey.trim()) patch.anthropicApiKey = anthropicKey.trim();
    if (openaiKey.trim()) patch.openaiApiKey = openaiKey.trim();
    if (geminiKey.trim()) patch.geminiApiKey = geminiKey.trim();
    if (ollamaBaseUrl.trim() !== (base.ollamaBaseUrl ?? '')) {
      patch.ollamaBaseUrl = ollamaBaseUrl.trim() || null;
    }
    return patch;
  }

  const settingsPatch = buildSettingsPatch();
  const hasSettingsChanges = Object.keys(settingsPatch).length > 0;
  const activeTemplate = TEMPLATES[template];

  function applyTemplate(next: QuickTemplate) {
    setTemplate(next);
    const tpl = TEMPLATES[next];
    setEvalName(tpl.name);
    setSystemPrompt(tpl.systemPrompt);
    setUserPrompt(tpl.userPrompt);
    setEvalPrompt(tpl.evalPrompt);
    setExpectedJson(tpl.expectedJson);
    setStepError(null);
  }

  function toggleModel(m: ModelSelectionDTO) {
    const k = modelKey(m);
    setSelectedModels((prev) =>
      prev.some((x) => modelKey(x) === k)
        ? prev.filter((x) => modelKey(x) !== k)
        : [...prev, m],
    );
  }

  async function handleTestConnection(provider: EvalProviderENUM) {
    setTestingProvider(provider);
    try {
      const key =
        provider === EvalProviderENUM.ANTHROPIC
          ? anthropicKey.trim() || undefined
          : provider === EvalProviderENUM.OPENAI
            ? openaiKey.trim() || undefined
            : provider === EvalProviderENUM.GEMINI
              ? geminiKey.trim() || undefined
              : undefined;
      const url =
        provider === EvalProviderENUM.OLLAMA
          ? ollamaBaseUrl.trim() || undefined
          : undefined;
      const res = await testProvider.mutateAsync({
        provider,
        ...(key ? { apiKey: key } : {}),
        ...(url ? { ollamaBaseUrl: url } : {}),
      });
      setTestMessages((prev) => ({
        ...prev,
        [provider]: { ok: res.ok, text: res.message },
      }));
    } catch (err) {
      setTestMessages((prev) => ({
        ...prev,
        [provider]: {
          ok: false,
          text: parseEvalSvcError(err).message || t('settings.testFailed'),
        },
      }));
    } finally {
      setTestingProvider(null);
    }
  }

  function handleNextFromStep1() {
    setStepError(null);
    if (!judgeModelId.trim()) {
      setStepError(t('wizard.errors.judgeModelRequired'));
      return;
    }
    setStep(2);
  }

  function handleNextFromStep2() {
    setStepError(null);
    if (!evalName.trim()) {
      setStepError(t('wizard.errors.nameRequired'));
      return;
    }
    if (!systemPrompt.trim() || !userPrompt.trim()) {
      setStepError(t('wizard.errors.promptsRequired'));
      return;
    }
    if (selectedModels.length === 0) {
      setStepError(t('wizard.errors.modelsRequired'));
      return;
    }
    if (activeTemplate.evalType !== EvalTypeENUM.RUBRIC) {
      try {
        JSON.parse(expectedJson || '{}');
      } catch {
        setStepError(t('wizard.errors.expectedJsonInvalid'));
        return;
      }
    }
    setStep(3);
  }

  async function handleApplyAndRun() {
    setApplyError(null);
    setIsApplying(true);
    try {
      if (hasSettingsChanges) {
        await updateSettings.mutateAsync(settingsPatch);
      }
      const trimmedTag = suiteTag.trim();
      const dto: CreateTestCaseDTO = {
        name: evalName.trim(),
        systemPrompt: systemPrompt.trim(),
        userPrompt: userPrompt.trim(),
        inputData: '',
        evalType: activeTemplate.evalType,
        ...(activeTemplate.evalType === EvalTypeENUM.RUBRIC
          ? { evalPrompt: evalPrompt.trim() || undefined }
          : { expectedJson: JSON.parse(expectedJson || '{}') as Record<string, unknown> }),
        models: selectedModels,
        tags: trimmedTag ? [trimmedTag] : [],
        enabled: true,
      };
      const created = await createTestCase.mutateAsync(dto);
      await runTestCase.mutateAsync({ testCaseId: created.id });
      const cleanBase = basePath.replace(/\/$/, '');
      navigate(`${cleanBase}/${encodeURIComponent(created.id)}`);
    } catch (err) {
      setApplyError(parseEvalSvcError(err).message || t('wizard.errors.applyFailed'));
    } finally {
      setIsApplying(false);
    }
  }

  if (settings.isLoading) {
    return (
      <div className="p-6 text-sm text-gray-500">{t('settings.loading')}</div>
    );
  }

  if (settings.isError || !settings.data) {
    return (
      <div className="m-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
        {t('settings.loadError')}
        <button
          type="button"
          className="ml-3 underline cursor-pointer"
          onClick={() => void settings.refetch()}
        >
          {t('settings.retry')}
        </button>
      </div>
    );
  }

  const steps: { id: WizardStep; label: string }[] = [
    { id: 1, label: t('wizard.steps.providers') },
    { id: 2, label: t('wizard.steps.firstEval') },
    { id: 3, label: t('wizard.steps.review') },
  ];

  return (
    <div className="mx-auto max-w-4xl px-6 py-8 space-y-6" data-testid="eval-setup-wizard">
      <header>
        <h1 className="text-2xl font-semibold text-gray-900">{t('wizard.title')}</h1>
        <p className="mt-1 text-sm text-gray-600">{t('wizard.subtitle')}</p>
      </header>

      <nav aria-label={t('wizard.stepsNavAria')} className="flex flex-wrap gap-2">
        {steps.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-current={step === s.id ? 'step' : undefined}
            onClick={() => {
              if (s.id < step) {
                setStepError(null);
                setStep(s.id);
              }
            }}
            className={[
              'rounded-full px-3 py-1.5 text-xs font-medium cursor-pointer border',
              step === s.id
                ? 'border-blue-600 bg-blue-600 text-white'
                : s.id < step
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-gray-200 bg-gray-50 text-gray-500',
            ].join(' ')}
          >
            {s.id}. {s.label}
          </button>
        ))}
      </nav>

      {step === 1 && (
        <section className="space-y-5 rounded-lg border border-gray-200 bg-white p-5">
          <div className="space-y-3">
            {providers.map(({ provider, labelKey, hasKey }) => {
              const value =
                provider === EvalProviderENUM.ANTHROPIC
                  ? anthropicKey
                  : provider === EvalProviderENUM.OPENAI
                    ? openaiKey
                    : provider === EvalProviderENUM.GEMINI
                      ? geminiKey
                      : ollamaBaseUrl;
              const onValueChange =
                provider === EvalProviderENUM.ANTHROPIC
                  ? setAnthropicKey
                  : provider === EvalProviderENUM.OPENAI
                    ? setOpenaiKey
                    : provider === EvalProviderENUM.GEMINI
                      ? setGeminiKey
                      : setOllamaBaseUrl;
              const testMsg = testMessages[provider];
              return (
                <div
                  key={provider}
                  className="rounded-md border border-gray-200 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-gray-900">
                      {t(labelKey)}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        hasKey
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {hasKey ? t('wizard.readyBadge') : t('wizard.needsKeyBadge')}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      aria-label={t(labelKey)}
                      type={provider === EvalProviderENUM.OLLAMA ? 'url' : 'password'}
                      autoComplete="off"
                      placeholder={
                        provider === EvalProviderENUM.OLLAMA
                          ? t('settings.ollamaUrlPlaceholder')
                          : t('wizard.providerKeyPlaceholder')
                      }
                      className="h-9 min-w-[220px] flex-1 rounded-md border border-gray-300 px-3 text-sm"
                      value={value}
                      onChange={(e) => onValueChange(e.target.value)}
                    />
                    <button
                      type="button"
                      disabled={testingProvider === provider}
                      onClick={() => void handleTestConnection(provider)}
                      className="h-9 cursor-pointer rounded-md border border-gray-300 bg-white px-3 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                      {testingProvider === provider
                        ? t('wizard.testing')
                        : t('wizard.testConnection')}
                    </button>
                  </div>
                  {testMsg && (
                    <p
                      role="status"
                      className={`text-xs ${testMsg.ok ? 'text-emerald-700' : 'text-red-700'}`}
                    >
                      {testMsg.text}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="border-t border-gray-200 pt-4 space-y-3">
            <h2 className="text-sm font-semibold text-gray-800">
              {t('wizard.judgeSectionTitle')}
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs font-medium text-gray-700">
                {t('wizard.judgeProviderLabel')}
                <select
                  className="mt-1 h-9 w-full rounded-md border border-gray-300 bg-white px-2 text-sm"
                  value={judgeProvider}
                  onChange={(e) => {
                    const next = e.target.value as EvalProviderENUM;
                    setJudgeProvider(next);
                    const firstModel =
                      catalog.data?.providers.find((p) => p.provider === next)
                        ?.models[0]?.modelId ?? '';
                    if (firstModel) setJudgeModelId(firstModel);
                  }}
                >
                  {providers.map((p) => (
                    <option key={p.provider} value={p.provider}>
                      {t(p.labelKey)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-medium text-gray-700">
                {t('wizard.judgeModelLabel')}
                {judgeProviderModels.length > 0 ? (
                  <select
                    className="mt-1 h-9 w-full rounded-md border border-gray-300 bg-white px-2 text-sm"
                    value={
                      judgeProviderModels.some((m) => m.modelId === judgeModelId)
                        ? judgeModelId
                        : ''
                    }
                    onChange={(e) => setJudgeModelId(e.target.value)}
                  >
                    <option value="">—</option>
                    {judgeProviderModels.map((m) => (
                      <option key={m.modelId} value={m.modelId}>
                        {m.modelId}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    className="mt-1 h-9 w-full rounded-md border border-gray-300 px-3 text-sm"
                    value={judgeModelId}
                    onChange={(e) => setJudgeModelId(e.target.value)}
                  />
                )}
              </label>
            </div>
          </div>

          {stepError && (
            <p role="alert" className="text-sm text-red-700">
              {stepError}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleNextFromStep1}
              className="h-9 cursor-pointer rounded-md bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700"
            >
              {t('wizard.next')}
            </button>
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="space-y-4 rounded-lg border border-gray-200 bg-white p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-medium text-gray-700">
              {t('wizard.templateLabel')}
              <select
                className="mt-1 h-9 w-full rounded-md border border-gray-300 bg-white px-2 text-sm"
                value={template}
                onChange={(e) => applyTemplate(e.target.value as QuickTemplate)}
              >
                <option value="rubric">{t('wizard.templates.rubric')}</option>
                <option value="exact">{t('wizard.templates.exact')}</option>
                <option value="schema">{t('wizard.templates.schema')}</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-gray-700">
              {t('wizard.optionalTagLabel')}
              <input
                placeholder={t('wizard.optionalTagPlaceholder')}
                className="mt-1 h-9 w-full rounded-md border border-gray-300 px-3 text-sm"
                value={suiteTag}
                onChange={(e) => setSuiteTag(e.target.value)}
              />
            </label>
          </div>

          <label className="block text-xs font-medium text-gray-700">
            {t('wizard.evalNameLabel')}
            <input
              className="mt-1 h-9 w-full rounded-md border border-gray-300 px-3 text-sm"
              value={evalName}
              onChange={(e) => setEvalName(e.target.value)}
            />
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-medium text-gray-700">
              {t('wizard.evalSystemPromptLabel')}
              <textarea
                rows={3}
                className="mt-1 w-full rounded-md border border-gray-300 p-2 text-sm"
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
              />
            </label>
            <label className="block text-xs font-medium text-gray-700">
              {t('wizard.evalUserPromptLabel')}
              <textarea
                rows={3}
                className="mt-1 w-full rounded-md border border-gray-300 p-2 text-sm"
                value={userPrompt}
                onChange={(e) => setUserPrompt(e.target.value)}
              />
            </label>
          </div>

          {activeTemplate.evalType === EvalTypeENUM.RUBRIC ? (
            <label className="block text-xs font-medium text-gray-700">
              {t('wizard.evalPromptLabel')}
              <textarea
                rows={2}
                className="mt-1 w-full rounded-md border border-gray-300 p-2 text-sm"
                value={evalPrompt}
                onChange={(e) => setEvalPrompt(e.target.value)}
              />
            </label>
          ) : (
            <label className="block text-xs font-medium text-gray-700">
              {t('wizard.evalExpectedJsonLabel')}
              <textarea
                rows={4}
                className="mt-1 w-full rounded-md border border-gray-300 p-2 font-mono text-xs"
                value={expectedJson}
                onChange={(e) => setExpectedJson(e.target.value)}
              />
            </label>
          )}

          <fieldset className="space-y-2">
            <legend className="text-xs font-medium text-gray-700">
              {t('wizard.modelsLabel')}
            </legend>
            {allModels.length === 0 ? (
              <p className="text-xs text-gray-500">{t('modelsPicker.noModels')}</p>
            ) : (
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {allModels.map((m) => {
                  const k = modelKey(m);
                  const checked = selectedModels.some((x) => modelKey(x) === k);
                  return (
                    <label
                      key={k}
                      className="inline-flex items-center gap-2 rounded border border-gray-200 px-2.5 py-1.5 text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleModel(m)}
                      />
                      <span className="font-mono">{m.provider}/{m.modelId}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </fieldset>

          {stepError && (
            <p role="alert" className="text-sm text-red-700">
              {stepError}
            </p>
          )}

          <div className="flex justify-between">
            <button
              type="button"
              onClick={() => {
                setStepError(null);
                setStep(1);
              }}
              className="h-9 cursor-pointer rounded-md border border-gray-300 bg-white px-4 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              {t('wizard.back')}
            </button>
            <button
              type="button"
              onClick={handleNextFromStep2}
              className="h-9 cursor-pointer rounded-md bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700"
            >
              {t('wizard.next')}
            </button>
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="space-y-4 rounded-lg border border-gray-200 bg-white p-5">
          <div className="space-y-2 text-sm text-gray-800">
            <div className="flex items-center justify-between border-b border-gray-100 pb-2">
              <span>
                {hasSettingsChanges
                  ? t('wizard.reviewSettingsSaving')
                  : t('wizard.reviewSettingsReusing')}
              </span>
              <span className="font-mono text-xs text-gray-600">
                {judgeProvider}/{judgeModelId}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-gray-100 pb-2">
              <span>
                {t('wizard.reviewTestCaseTitle')}: <strong>{evalName}</strong> ({activeTemplate.evalType})
              </span>
              <span className="text-xs text-gray-600">
                {suiteTag.trim()
                  ? t('wizard.reviewSuiteTag', { tag: suiteTag.trim() })
                  : t('wizard.reviewNoSuiteTag')}
              </span>
            </div>
            <p className="text-xs text-gray-600">
              {t('wizard.reviewModelsCount', { count: selectedModels.length })}:{' '}
              <span className="font-mono">
                {selectedModels.map((m) => `${m.provider}/${m.modelId}`).join(', ')}
              </span>
            </p>
          </div>

          {applyError && (
            <p role="alert" className="text-sm text-red-700">
              {applyError}
            </p>
          )}

          <div className="flex justify-between">
            <button
              type="button"
              disabled={isApplying}
              onClick={() => setStep(2)}
              className="h-9 cursor-pointer rounded-md border border-gray-300 bg-white px-4 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              {t('wizard.back')}
            </button>
            <button
              type="button"
              disabled={isApplying}
              onClick={() => void handleApplyAndRun()}
              className="h-9 cursor-pointer rounded-md bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {isApplying ? t('wizard.applying') : t('wizard.applyAndRun')}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
