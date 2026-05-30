import React, { useState } from 'react';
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
  keyMarkedForClear: 'Will be cleared on Save',
  keyWillClearOnSave: 'The stored key will be removed when you click Save.',
  replace: 'Replace',
  set: 'Set',
  cancel: 'Cancel',
  undo: 'Undo',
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

interface KeyFieldState {
  pending: string | null | typeof CLEAR_SENTINEL;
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

  // Sync the editable judge fields from server data when it (re)loads. This is
  // React's "adjusting state when data changes" pattern (set state during render,
  // not in an effect): it re-syncs on every new `data` reference — matching the
  // prior [data]-keyed effect — and converges because `syncedFrom` then equals
  // `data`, so the branch is skipped on the immediate re-render.
  //
  // The sentinel starts at undefined (NOT `data`): a react-query cache hit makes
  // `data` present on the very first render, and we still need to sync from it.
  const [syncedFrom, setSyncedFrom] = useState<typeof data>(undefined);
  if (data && data !== syncedFrom) {
    setSyncedFrom(data);
    setJudgeProvider(data.judgeModelProvider);
    setJudgeModelId(data.judgeModelId);
    setOllamaBaseUrl(data.ollamaBaseUrl ?? '');
  }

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
  const willClear = state.pending === CLEAR_SENTINEL;
  // "editing" = the password input is open. The Clear sentinel is NOT editing —
  // it shows a "will clear on Save" notice with an Undo affordance instead.
  const editing = state.pending !== null && !willClear;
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
            placeholder={STRINGS.keyEditing}
            aria-label={label}
            className="block flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm font-mono focus-visible:outline-2 focus-visible:outline-blue-500"
          />
          <button
            type="button"
            onClick={() => setState({ pending: null })}
            className="cursor-pointer rounded px-2 py-1 text-xs text-gray-600 hover:bg-gray-100"
          >
            {STRINGS.cancel}
          </button>
        </div>
      ) : willClear ? (
        <div className="flex items-center gap-2">
          <span className="flex-1 text-sm text-red-600 font-mono">
            {STRINGS.keyMarkedForClear}
          </span>
          <button
            type="button"
            onClick={() => setState({ pending: null })}
            className="cursor-pointer rounded px-2 py-1 text-xs text-gray-600 hover:bg-gray-100"
          >
            {STRINGS.undo}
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
            {isStored ? STRINGS.replace : STRINGS.set}
          </button>
          {isStored && (
            <button
              type="button"
              onClick={() => setState({ pending: CLEAR_SENTINEL })}
              className="cursor-pointer rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50"
              aria-label={`${STRINGS.keyClear}: ${label}`}
            >
              {STRINGS.keyClear}
            </button>
          )}
        </div>
      )}
      {willClear && (
        <p className="mt-1 text-xs text-red-600">{STRINGS.keyWillClearOnSave}</p>
      )}
      {!editing && !willClear && !isStored && (
        <p className="mt-1 text-xs text-gray-400">{STRINGS.keyHintEmpty}</p>
      )}
    </div>
  );
}
