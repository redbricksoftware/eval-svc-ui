import React, { useEffect, useState } from 'react';
import { EvalProviderENUM } from '@kineticflux/shared-dto/enums/eval-provider.enum';
import type { UpdateEvalSettingsDTO } from '@kineticflux/shared-dto/eval/eval-settings.dto';
import {
  useEvalSettings,
  useUpdateEvalSettings,
} from '../../../hooks/useEvalSettings';

const STRINGS = {
  title: 'Settings',
  judgeSection: 'Judge model',
  apiKeysSection: 'Provider API keys',
  ollamaSection: 'Ollama',
  judgeProviderLabel: 'Provider',
  judgeModelLabel: 'Model ID',
  judgeModelRequired: 'A judge model ID is required.',
  ollamaUrlLabel: 'Base URL',
  anthropicKeyLabel: 'Anthropic API key',
  openaiKeyLabel: 'OpenAI API key',
  geminiKeyLabel: 'Gemini API key',
  saveButton: 'Save changes',
  saving: 'Saving…',
  saved: 'Saved',
  loading: 'Loading settings…',
  loadError: "Couldn't load settings.",
  keyStored: '•••••••• (stored)',
  keyEditing: 'Enter new key',
  keyClear: 'Clear stored key',
  keyHintEmpty:
    'Not set. Enter a key here to enable this provider.',
  keyHintStored:
    'A key is stored. Enter a new value to replace it, or click Clear.',
  providerHint:
    'The judge LLM that scores JSON_REQUIRED_CLOSE / JSON_EXACT_SHAPE_CLOSE / AGENT cells. Switching providers takes effect immediately on the next run — no restart required.',
};

const PROVIDERS: { value: EvalProviderENUM; label: string }[] = [
  { value: EvalProviderENUM.ANTHROPIC, label: 'Anthropic' },
  { value: EvalProviderENUM.OPENAI, label: 'OpenAI' },
  { value: EvalProviderENUM.GEMINI, label: 'Gemini' },
  { value: EvalProviderENUM.OLLAMA, label: 'Ollama (local)' },
];

interface KeyFieldState {
  // `null` = "field is closed, key state unchanged from server."
  // string = "user is editing; this value will be sent on Save."
  // '' (empty string) = "user clicked Clear; key will be set to null."
  pending: string | null;
}

export function SettingsPage() {
  const { data, isLoading, isError, refetch } = useEvalSettings();
  const mutation = useUpdateEvalSettings();

  const [judgeProvider, setJudgeProvider] = useState<EvalProviderENUM>(
    EvalProviderENUM.ANTHROPIC,
  );
  const [judgeModelId, setJudgeModelId] = useState('');
  const [ollamaBaseUrl, setOllamaBaseUrl] = useState('');
  const [anthropicKey, setAnthropicKey] = useState<KeyFieldState>({
    pending: null,
  });
  const [openaiKey, setOpenaiKey] = useState<KeyFieldState>({ pending: null });
  const [geminiKey, setGeminiKey] = useState<KeyFieldState>({ pending: null });

  useEffect(() => {
    if (data) {
      setJudgeProvider(data.judgeModelProvider);
      setJudgeModelId(data.judgeModelId);
      setOllamaBaseUrl(data.ollamaBaseUrl ?? '');
    }
  }, [data]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12 text-sm text-gray-400">
        {STRINGS.loading}
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="m-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {STRINGS.loadError}
        <button
          type="button"
          onClick={() => refetch()}
          className="ml-3 cursor-pointer text-red-800 underline focus-visible:outline-2 focus-visible:outline-blue-500"
        >
          Retry
        </button>
      </div>
    );
  }

  // The judge model id is required server-side — a blank value would PATCH an
  // empty string and break the next eval run. Gate Save (and the submit path)
  // on a non-empty, trimmed value.
  const judgeModelValid = judgeModelId.trim().length > 0;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!judgeModelValid) return;
    const patch: UpdateEvalSettingsDTO = {};
    if (judgeProvider !== data.judgeModelProvider)
      patch.judgeModelProvider = judgeProvider;
    const trimmedJudgeModelId = judgeModelId.trim();
    if (trimmedJudgeModelId !== data.judgeModelId) patch.judgeModelId = trimmedJudgeModelId;
    const currentOllama = data.ollamaBaseUrl ?? '';
    if (ollamaBaseUrl !== currentOllama)
      patch.ollamaBaseUrl = ollamaBaseUrl || null;
    if (anthropicKey.pending !== null)
      patch.anthropicApiKey = anthropicKey.pending || null;
    if (openaiKey.pending !== null)
      patch.openaiApiKey = openaiKey.pending || null;
    if (geminiKey.pending !== null)
      patch.geminiApiKey = geminiKey.pending || null;

    mutation.mutate(patch, {
      onSuccess: () => {
        // Reset the API-key field editing state — the next render reflects
        // the new "stored" status from the server.
        setAnthropicKey({ pending: null });
        setOpenaiKey({ pending: null });
        setGeminiKey({ pending: null });
      },
    });
  };

  return (
    <div className="mx-auto max-w-3xl px-6 py-8" data-testid="settings-page">
      <h1 className="text-2xl font-semibold text-gray-900 mb-6">
        {STRINGS.title}
      </h1>

      <form onSubmit={handleSave} className="space-y-8">
        {/* Judge model */}
        <section className="rounded-md border border-gray-200 bg-white px-5 py-4 space-y-3">
          <h2 className="text-sm font-semibold text-gray-700">
            {STRINGS.judgeSection}
          </h2>
          <p className="text-xs text-gray-500">{STRINGS.providerHint}</p>
          <div className="space-y-3">
            <label className="block">
              <span className="block text-xs font-medium text-gray-600 mb-1">
                {STRINGS.judgeProviderLabel}
              </span>
              <select
                value={judgeProvider}
                onChange={(e) =>
                  setJudgeProvider(e.target.value as EvalProviderENUM)
                }
                className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-500"
              >
                {PROVIDERS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-gray-600 mb-1">
                {STRINGS.judgeModelLabel}
              </span>
              <input
                type="text"
                value={judgeModelId}
                onChange={(e) => setJudgeModelId(e.target.value)}
                placeholder="claude-sonnet-4-6"
                aria-invalid={!judgeModelValid}
                className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm font-mono focus-visible:outline-2 focus-visible:outline-blue-500"
              />
              {!judgeModelValid && (
                <span className="mt-1 block text-xs text-red-600" role="alert">
                  {STRINGS.judgeModelRequired}
                </span>
              )}
            </label>
          </div>
        </section>

        {/* Ollama URL */}
        <section className="rounded-md border border-gray-200 bg-white px-5 py-4 space-y-3">
          <h2 className="text-sm font-semibold text-gray-700">
            {STRINGS.ollamaSection}
          </h2>
          <label className="block">
            <span className="block text-xs font-medium text-gray-600 mb-1">
              {STRINGS.ollamaUrlLabel}
            </span>
            <input
              type="text"
              value={ollamaBaseUrl}
              onChange={(e) => setOllamaBaseUrl(e.target.value)}
              placeholder="http://localhost:11434"
              className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm font-mono focus-visible:outline-2 focus-visible:outline-blue-500"
            />
          </label>
        </section>

        {/* API keys */}
        <section className="rounded-md border border-gray-200 bg-white px-5 py-4 space-y-4">
          <h2 className="text-sm font-semibold text-gray-700">
            {STRINGS.apiKeysSection}
          </h2>
          <ApiKeyField
            label={STRINGS.anthropicKeyLabel}
            isStored={data.hasAnthropicKey}
            state={anthropicKey}
            setState={setAnthropicKey}
          />
          <ApiKeyField
            label={STRINGS.openaiKeyLabel}
            isStored={data.hasOpenaiKey}
            state={openaiKey}
            setState={setOpenaiKey}
          />
          <ApiKeyField
            label={STRINGS.geminiKeyLabel}
            isStored={data.hasGeminiKey}
            state={geminiKey}
            setState={setGeminiKey}
          />
        </section>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={mutation.isPending || !judgeModelValid}
            className="cursor-pointer rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-white"
          >
            {mutation.isPending ? STRINGS.saving : STRINGS.saveButton}
          </button>
          {mutation.isSuccess && !mutation.isPending && (
            <span className="text-sm text-green-600">{STRINGS.saved}</span>
          )}
          {mutation.isError && (
            <span className="text-sm text-red-600">
              {(mutation.error as Error).message}
            </span>
          )}
        </div>
      </form>
    </div>
  );
}

interface ApiKeyFieldProps {
  label: string;
  isStored: boolean;
  state: KeyFieldState;
  setState: (s: KeyFieldState) => void;
}

function ApiKeyField({ label, isStored, state, setState }: ApiKeyFieldProps) {
  const editing = state.pending !== null;
  const willClear = state.pending === '';
  return (
    <div>
      <label className="block">
        <span className="block text-xs font-medium text-gray-600 mb-1">
          {label}
        </span>
        {editing ? (
          <div className="flex items-center gap-2">
            <input
              type="password"
              value={state.pending ?? ''}
              onChange={(e) => setState({ pending: e.target.value })}
              placeholder={STRINGS.keyEditing}
              className="block flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm font-mono focus-visible:outline-2 focus-visible:outline-blue-500"
            />
            <button
              type="button"
              onClick={() => setState({ pending: null })}
              className="cursor-pointer rounded px-2 py-1 text-xs text-gray-600 hover:bg-gray-100"
            >
              Cancel
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="flex-1 text-sm text-gray-500 font-mono">
              {isStored ? STRINGS.keyStored : '—'}
            </span>
            <button
              type="button"
              onClick={() => setState({ pending: '' })}
              className="cursor-pointer rounded px-2 py-1 text-xs border border-gray-300 text-gray-700 hover:bg-gray-100"
            >
              {isStored ? 'Replace' : 'Set'}
            </button>
            {isStored && (
              <button
                type="button"
                onClick={() => setState({ pending: '' })}
                className="cursor-pointer rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                aria-label={STRINGS.keyClear}
              >
                {STRINGS.keyClear}
              </button>
            )}
          </div>
        )}
      </label>
      {editing && willClear && (
        <p className="mt-1 text-xs text-red-600">
          Will clear the stored key on Save.
        </p>
      )}
      {!editing && !isStored && (
        <p className="mt-1 text-xs text-gray-400">{STRINGS.keyHintEmpty}</p>
      )}
    </div>
  );
}
