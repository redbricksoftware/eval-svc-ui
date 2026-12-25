import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { EvalProviderENUM } from '@redbricksoftware/eval-svc-sdk/types';
import type { UpdateEvalSettingsDTO } from '@redbricksoftware/eval-svc-sdk/types';
import {
  useEvalSettings,
  useUpdateEvalSettings,
  useTestProviderKey,
} from '../../../hooks/useEvalSettings';
import { useCatalogModels } from '../../../hooks/useCatalogModels';
import { EVAL_SVC_I18N_NS } from '../../../i18n';
import { parseEvalSvcError } from '../../../errors/parseEvalSvcError';

// Provider order + their i18n label keys. Labels are resolved through t() at
// render so they translate; the order/value pairing stays code-side.
const PROVIDERS: { value: EvalProviderENUM; labelKey: string }[] = [
  { value: EvalProviderENUM.ANTHROPIC, labelKey: 'settings.providers.anthropic' },
  { value: EvalProviderENUM.OPENAI, labelKey: 'settings.providers.openai' },
  { value: EvalProviderENUM.GEMINI, labelKey: 'settings.providers.gemini' },
  { value: EvalProviderENUM.OLLAMA, labelKey: 'settings.providers.ollamaLocal' },
];

// `null`        = "field is closed, key state unchanged from server."
// a string      = "user is editing the input; this value is sent on Save."
//                 (an empty editing string sends nothing — see handleSave.)
// CLEAR_SENTINEL = "user clicked Clear; the key will be set to null on Save."
//
// Replace/Set and Clear MUST map to different states. Previously both wrote
// `{ pending: '' }`, so Clear was dead code: it opened the editor in the exact
// state Replace produced, and an empty editor sends nothing on Save. The
// sentinel makes Clear an explicit, distinct "set to null" intent.
const CLEAR_SENTINEL = Symbol('clear-key');
const CUSTOM_MODEL_SENTINEL = '__custom__';

interface KeyFieldState {
  pending: string | null | typeof CLEAR_SENTINEL;
}

interface ProviderTestState {
  status: 'idle' | 'testing' | 'ok' | 'error';
  message?: string;
  latencyMs?: number;
}

const IDLE_TEST_STATE: ProviderTestState = { status: 'idle' };

function createInitialTestStates(): Record<EvalProviderENUM, ProviderTestState> {
  return {
    [EvalProviderENUM.ANTHROPIC]: IDLE_TEST_STATE,
    [EvalProviderENUM.OPENAI]: IDLE_TEST_STATE,
    [EvalProviderENUM.GEMINI]: IDLE_TEST_STATE,
    [EvalProviderENUM.OLLAMA]: IDLE_TEST_STATE,
  };
}

export function SettingsPage() {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  const { data, isLoading, isError, refetch } = useEvalSettings();
  const { data: catalog } = useCatalogModels();
  const mutation = useUpdateEvalSettings();
  const testMutation = useTestProviderKey();

  const [judgeProvider, setJudgeProvider] = useState<EvalProviderENUM>(
    EvalProviderENUM.ANTHROPIC,
  );
  const [judgeModelId, setJudgeModelId] = useState('');
  const [useCustomJudgeModel, setUseCustomJudgeModel] = useState(false);
  const [ollamaBaseUrl, setOllamaBaseUrl] = useState('');
  const [anthropicKey, setAnthropicKey] = useState<KeyFieldState>({
    pending: null,
  });
  const [openaiKey, setOpenaiKey] = useState<KeyFieldState>({ pending: null });
  const [geminiKey, setGeminiKey] = useState<KeyFieldState>({ pending: null });
  const [testStates, setTestStates] = useState<
    Record<EvalProviderENUM, ProviderTestState>
  >(createInitialTestStates);

  const clearTestState = (provider: EvalProviderENUM) => {
    setTestStates((prev) =>
      prev[provider].status === 'idle'
        ? prev
        : { ...prev, [provider]: IDLE_TEST_STATE },
    );
  };

  const handleTestProvider = async (
    provider: EvalProviderENUM,
    opts?: { apiKey?: string; ollamaBaseUrl?: string },
  ) => {
    setTestStates((prev) => ({
      ...prev,
      [provider]: { status: 'testing' },
    }));
    try {
      const res = await testMutation.mutateAsync({
        provider,
        ...(opts?.apiKey !== undefined ? { apiKey: opts.apiKey } : {}),
        ...(opts?.ollamaBaseUrl !== undefined
          ? { ollamaBaseUrl: opts.ollamaBaseUrl }
          : {}),
      });
      setTestStates((prev) => ({
        ...prev,
        [provider]: {
          status: res.ok ? 'ok' : 'error',
          message: res.message,
          latencyMs: res.latencyMs,
        },
      }));
    } catch (err) {
      setTestStates((prev) => ({
        ...prev,
        [provider]: {
          status: 'error',
          message: parseEvalSvcError(err).message || t('settings.testFailed'),
        },
      }));
    }
  };

  // Sync the editable judge fields from server data when it (re)loads. This is
  // React's "adjusting state when data changes" pattern (set state during render,
  // not in an effect): it runs on every new `data` reference — initial load, a
  // window-focus refetch, or the mutation writing its response back to the cache
  // — and converges because we ALWAYS advance `syncedFrom` to `data`, so the
  // branch is skipped on the immediate re-render (no infinite loop).
  //
  // The sentinel starts at undefined (NOT `data`): a react-query cache hit makes
  // `data` present on the very first render, and we still need to sync from it.
  //
  // Dirty-guard (settingspage-1-3): a background refetch must NOT clobber a
  // field the user has edited since the last seed. We detect an unsaved edit by
  // comparing the current field value against `prev` — the server baseline we
  // last seeded from — and skip re-seeding any field that diverges. On the very
  // first load (`prev === undefined`) there are no edits to preserve, so every
  // field seeds unconditionally. `syncedFrom` still advances every time, so an
  // edited field survives repeated refetches (it keeps diverging from each
  // successive baseline) without ever looping.
  const [syncedFrom, setSyncedFrom] = useState<typeof data>(undefined);
  if (data && data !== syncedFrom) {
    const prev = syncedFrom;
    setSyncedFrom(data);
    if (!prev || judgeProvider === prev.judgeModelProvider) {
      setJudgeProvider(data.judgeModelProvider);
    }
    if (!prev || judgeModelId === prev.judgeModelId) {
      setJudgeModelId(data.judgeModelId);
    }
    if (!prev || ollamaBaseUrl === (prev.ollamaBaseUrl ?? '')) {
      setOllamaBaseUrl(data.ollamaBaseUrl ?? '');
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12 text-sm text-gray-400">
        {t('settings.loading')}
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="m-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {t('settings.loadError')}
        <button
          type="button"
          onClick={() => refetch()}
          className="ml-3 cursor-pointer text-red-800 underline focus-visible:outline-2 focus-visible:outline-blue-500"
        >
          {t('settings.retry')}
        </button>
      </div>
    );
  }

  // The judge model id is required server-side — a blank value would PATCH an
  // empty string and break the next eval run. Gate Save (and the submit path)
  // on a non-empty, trimmed value.
  const judgeModelValid = judgeModelId.trim().length > 0;
  const providerModels =
    catalog?.providers.find((p) => p.provider === judgeProvider)?.models ?? [];
  const showModelDropdown = providerModels.length > 0 && !useCustomJudgeModel;
  const judgeModelInList = providerModels.some(
    (m) => m.modelId === judgeModelId,
  );

  // Build the minimal PATCH: only fields that differ from the server baseline
  // (`data`). This is the single source of truth for BOTH the request body and
  // the dirty check below, so `isDirty` is true exactly when a Save would send a
  // non-empty body — no empty no-op PATCH (settingspage-1-2).
  const buildPatch = (): UpdateEvalSettingsDTO => {
    const patch: UpdateEvalSettingsDTO = {};
    if (judgeProvider !== data.judgeModelProvider)
      patch.judgeModelProvider = judgeProvider;
    const trimmedJudgeModelId = judgeModelId.trim();
    if (trimmedJudgeModelId !== data.judgeModelId)
      patch.judgeModelId = trimmedJudgeModelId;
    const currentOllama = data.ollamaBaseUrl ?? '';
    if (ollamaBaseUrl !== currentOllama)
      patch.ollamaBaseUrl = ollamaBaseUrl || null;
    const keyPatchValue = (s: KeyFieldState): string | null | undefined => {
      if (s.pending === null) return undefined; // unchanged
      if (s.pending === CLEAR_SENTINEL) return null; // explicit clear
      const trimmed = s.pending.trim();
      // An open-but-empty editor is a no-op (use Clear to remove a stored key).
      return trimmed.length > 0 ? trimmed : undefined;
    };
    const anthropicPatch = keyPatchValue(anthropicKey);
    if (anthropicPatch !== undefined) patch.anthropicApiKey = anthropicPatch;
    const openaiPatch = keyPatchValue(openaiKey);
    if (openaiPatch !== undefined) patch.openaiApiKey = openaiPatch;
    const geminiPatch = keyPatchValue(geminiKey);
    if (geminiPatch !== undefined) patch.geminiApiKey = geminiPatch;
    return patch;
  };

  const patch = buildPatch();
  // "Dirty" = at least one editable field diverges from the server baseline.
  // Drives Save-enablement (settingspage-1-2) and the "Saved" indicator
  // (settingspage-1-1) so both track actual cleanliness, not stale mutation flags.
  const isDirty = Object.keys(patch).length > 0;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    // Guard the submit path: no invalid model, and never fire an empty PATCH.
    if (!judgeModelValid || !isDirty) return;
    mutation.mutate(patch, {
      onSuccess: () => {
        // Reset the API-key field editing state — the next render reflects
        // the new "stored" status from the server.
        setAnthropicKey({ pending: null });
        setOpenaiKey({ pending: null });
        setGeminiKey({ pending: null });
        setTestStates(createInitialTestStates());
      },
    });
  };

  return (
    <div className="mx-auto max-w-3xl px-6 py-8" data-testid="settings-page">
      <h1 className="text-2xl font-semibold text-gray-900 mb-6">
        {t('settings.title')}
      </h1>

      <form onSubmit={handleSave} className="space-y-8">
        {/* Judge model */}
        <section className="rounded-md border border-gray-200 bg-white px-5 py-4 space-y-3">
          <h2 className="text-sm font-semibold text-gray-700">
            {t('settings.judgeSection')}
          </h2>
          <p className="text-xs text-gray-500">{t('settings.providerHint')}</p>
          <div className="space-y-3">
            <label className="block">
              <span className="block text-xs font-medium text-gray-600 mb-1">
                {t('settings.judgeProviderLabel')}
              </span>
              <select
                value={judgeProvider}
                onChange={(e) => {
                  const nextProvider = e.target.value as EvalProviderENUM;
                  setJudgeProvider(nextProvider);
                  setUseCustomJudgeModel(false);
                  const nextModels =
                    catalog?.providers.find((p) => p.provider === nextProvider)
                      ?.models ?? [];
                  if (
                    nextModels.length > 0 &&
                    !nextModels.some((m) => m.modelId === judgeModelId)
                  ) {
                    setJudgeModelId(nextModels[0].modelId);
                  }
                }}
                className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-500"
              >
                {PROVIDERS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {t(p.labelKey)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-gray-600 mb-1">
                {t('settings.judgeModelLabel')}
              </span>
              {showModelDropdown ? (
                <select
                  value={judgeModelId}
                  onChange={(e) => {
                    if (e.target.value === CUSTOM_MODEL_SENTINEL) {
                      setUseCustomJudgeModel(true);
                    } else {
                      setJudgeModelId(e.target.value);
                    }
                  }}
                  aria-invalid={!judgeModelValid}
                  aria-describedby={
                    !judgeModelValid ? 'judge-model-error' : undefined
                  }
                  className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm font-mono focus-visible:outline-2 focus-visible:outline-blue-500"
                >
                  {judgeModelId && !judgeModelInList && (
                    <option value={judgeModelId}>{judgeModelId}</option>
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
                    value={judgeModelId}
                    onChange={(e) => setJudgeModelId(e.target.value)}
                    placeholder={t('settings.judgeModelPlaceholder')}
                    aria-invalid={!judgeModelValid}
                    aria-describedby={
                      !judgeModelValid ? 'judge-model-error' : undefined
                    }
                    className="block flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm font-mono focus-visible:outline-2 focus-visible:outline-blue-500"
                  />
                  {providerModels.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setUseCustomJudgeModel(false);
                        if (!judgeModelId.trim()) {
                          setJudgeModelId(providerModels[0].modelId);
                        }
                      }}
                      className="cursor-pointer whitespace-nowrap rounded border border-gray-300 px-3 py-2 text-xs text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-500"
                    >
                      {t('settings.judgeModelUseDropdown')}
                    </button>
                  )}
                </div>
              )}
              {!judgeModelValid && (
                <span
                  id="judge-model-error"
                  className="mt-1 block text-xs text-red-600"
                  role="alert"
                >
                  {t('settings.judgeModelRequired')}
                </span>
              )}
            </label>
          </div>
        </section>

        {/* Ollama URL */}
        <section className="rounded-md border border-gray-200 bg-white px-5 py-4 space-y-3">
          <h2 className="text-sm font-semibold text-gray-700">
            {t('settings.ollamaSection')}
          </h2>
          <div className="space-y-1">
            <label className="block">
              <span className="block text-xs font-medium text-gray-600 mb-1">
                {t('settings.ollamaUrlLabel')}
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={ollamaBaseUrl}
                  onChange={(e) => {
                    setOllamaBaseUrl(e.target.value);
                    clearTestState(EvalProviderENUM.OLLAMA);
                  }}
                  placeholder={t('settings.ollamaUrlPlaceholder')}
                  className="block flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm font-mono focus-visible:outline-2 focus-visible:outline-blue-500"
                />
                <button
                  type="button"
                  disabled={
                    ollamaBaseUrl.trim().length === 0 ||
                    testStates[EvalProviderENUM.OLLAMA].status === 'testing'
                  }
                  onClick={() =>
                    void handleTestProvider(EvalProviderENUM.OLLAMA, {
                      ollamaBaseUrl: ollamaBaseUrl.trim(),
                    })
                  }
                  aria-label={t('settings.testOllamaAria')}
                  className="cursor-pointer whitespace-nowrap rounded border border-gray-300 px-3 py-2 text-xs text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-blue-500"
                >
                  {testStates[EvalProviderENUM.OLLAMA].status === 'testing'
                    ? t('settings.testingKey')
                    : t('settings.testOllama')}
                </button>
              </div>
            </label>
            <ProviderTestStatus state={testStates[EvalProviderENUM.OLLAMA]} />
          </div>
        </section>

        {/* API keys */}
        <section className="rounded-md border border-gray-200 bg-white px-5 py-4 space-y-4">
          <h2 className="text-sm font-semibold text-gray-700">
            {t('settings.apiKeysSection')}
          </h2>
          <ApiKeyField
            label={t('settings.anthropicKeyLabel')}
            isStored={data.hasAnthropicKey}
            state={anthropicKey}
            setState={(s) => {
              setAnthropicKey(s);
              clearTestState(EvalProviderENUM.ANTHROPIC);
            }}
            testState={testStates[EvalProviderENUM.ANTHROPIC]}
            onTest={(apiKey) =>
              void handleTestProvider(
                EvalProviderENUM.ANTHROPIC,
                apiKey !== undefined ? { apiKey } : undefined,
              )
            }
            t={t}
          />
          <ApiKeyField
            label={t('settings.openaiKeyLabel')}
            isStored={data.hasOpenaiKey}
            state={openaiKey}
            setState={(s) => {
              setOpenaiKey(s);
              clearTestState(EvalProviderENUM.OPENAI);
            }}
            testState={testStates[EvalProviderENUM.OPENAI]}
            onTest={(apiKey) =>
              void handleTestProvider(
                EvalProviderENUM.OPENAI,
                apiKey !== undefined ? { apiKey } : undefined,
              )
            }
            t={t}
          />
          <ApiKeyField
            label={t('settings.geminiKeyLabel')}
            isStored={data.hasGeminiKey}
            state={geminiKey}
            setState={(s) => {
              setGeminiKey(s);
              clearTestState(EvalProviderENUM.GEMINI);
            }}
            testState={testStates[EvalProviderENUM.GEMINI]}
            onTest={(apiKey) =>
              void handleTestProvider(
                EvalProviderENUM.GEMINI,
                apiKey !== undefined ? { apiKey } : undefined,
              )
            }
            t={t}
          />
        </section>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={mutation.isPending || !judgeModelValid || !isDirty}
            className="cursor-pointer rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-blue-500"
          >
            {mutation.isPending ? t('settings.saving') : t('settings.saveButton')}
          </button>
          {/* Gate "Saved" on cleanliness: react-query keeps `isSuccess` true until
              the next mutate, so without `!isDirty` the green text would linger
              (falsely signaling clean) once the user resumes editing (1-1). The
              error text stays ungated — a failed save leaves the form dirty, and
              the message must persist to explain why. */}
          {mutation.isSuccess && !mutation.isPending && !isDirty && (
            <span className="text-sm text-green-600">{t('settings.saved')}</span>
          )}
          {mutation.isError && (
            <span className="text-sm text-red-600">
              {parseEvalSvcError(mutation.error).message}
            </span>
          )}
        </div>
      </form>
    </div>
  );
}

function ProviderTestStatus({ state }: { state: ProviderTestState }) {
  if (state.status === 'ok') {
    return (
      <p className="mt-1 text-xs text-green-600">
        ✓ {state.message}
        {state.latencyMs !== undefined ? ` (${state.latencyMs}ms)` : ''}
      </p>
    );
  }
  if (state.status === 'error') {
    return (
      <p className="mt-1 text-xs text-red-600" role="alert">
        ✕ {state.message}
      </p>
    );
  }
  return null;
}

interface ApiKeyFieldProps {
  label: string;
  isStored: boolean;
  state: KeyFieldState;
  setState: (s: KeyFieldState) => void;
  testState: ProviderTestState;
  onTest: (apiKey?: string) => void;
  t: TFunction;
}

function ApiKeyField({
  label,
  isStored,
  state,
  setState,
  testState,
  onTest,
  t,
}: ApiKeyFieldProps) {
  const willClear = state.pending === CLEAR_SENTINEL;
  // "editing" = the password input is open. The Clear sentinel is NOT editing —
  // it shows a "will clear on Save" notice with an Undo affordance instead.
  const editing = state.pending !== null && !willClear;
  const trimmedPending =
    typeof state.pending === 'string' ? state.pending.trim() : '';
  const isTesting = testState.status === 'testing';
  // Controls live OUTSIDE the <label>: nesting buttons inside a <label> makes
  // the label's text bleed into every button's accessible name (so Replace and
  // Clear both resolve to "…Clear stored key…"). The label now wraps only the
  // field caption + its primary control.
  return (
    <div className="space-y-1">
      <span className="block text-xs font-medium text-gray-600">{label}</span>
      {editing ? (
        <div className="flex items-center gap-2">
          <input
            type="password"
            value={typeof state.pending === 'string' ? state.pending : ''}
            onChange={(e) => setState({ pending: e.target.value })}
            placeholder={t('settings.keyEditing')}
            aria-label={label}
            autoComplete="off"
            spellCheck={false}
            className="block flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm font-mono focus-visible:outline-2 focus-visible:outline-blue-500"
          />
          {trimmedPending.length > 0 && (
            <button
              type="button"
              disabled={isTesting}
              onClick={() => onTest(trimmedPending)}
              aria-label={t('settings.testKeyAria', { label })}
              className="cursor-pointer rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isTesting ? t('settings.testingKey') : t('settings.testKey')}
            </button>
          )}
          <button
            type="button"
            onClick={() => setState({ pending: null })}
            className="cursor-pointer rounded px-2 py-1 text-xs text-gray-600 hover:bg-gray-100"
          >
            {t('settings.cancel')}
          </button>
        </div>
      ) : willClear ? (
        <div className="flex items-center gap-2">
          <span className="flex-1 text-sm text-red-600 font-mono">
            {t('settings.keyMarkedForClear')}
          </span>
          <button
            type="button"
            onClick={() => setState({ pending: null })}
            className="cursor-pointer rounded px-2 py-1 text-xs text-gray-600 hover:bg-gray-100"
          >
            {t('settings.undo')}
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <span className="flex-1 text-sm text-gray-500 font-mono">
            {isStored ? t('settings.keyStored') : t('settings.dash')}
          </span>
          {isStored && (
            <button
              type="button"
              disabled={isTesting}
              onClick={() => onTest()}
              aria-label={t('settings.testKeyAria', { label })}
              className="cursor-pointer rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isTesting ? t('settings.testingKey') : t('settings.testKey')}
            </button>
          )}
          <button
            type="button"
            onClick={() => setState({ pending: '' })}
            className="cursor-pointer rounded px-2 py-1 text-xs border border-gray-300 text-gray-700 hover:bg-gray-100"
          >
            {isStored ? t('settings.replace') : t('settings.set')}
          </button>
          {isStored && (
            <button
              type="button"
              onClick={() => setState({ pending: CLEAR_SENTINEL })}
              className="cursor-pointer rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50"
              aria-label={t('settings.keyClearAria', { label, action: t('settings.keyClear') })}
            >
              {t('settings.keyClear')}
            </button>
          )}
        </div>
      )}
      <ProviderTestStatus state={testState} />
      {willClear && (
        <p className="mt-1 text-xs text-red-600">{t('settings.keyWillClearOnSave')}</p>
      )}
      {!editing && !willClear && !isStored && (
        <p className="mt-1 text-xs text-gray-400">{t('settings.keyHintEmpty')}</p>
      )}
    </div>
  );
}
