import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../../../setup';
import { makeWrapper, makeQueryClient } from '../../../test-utils';
import { SettingsPage } from '../../../../src/components/admin/Settings/SettingsPage';
import { useCatalogModels } from '../../../../src/hooks/useCatalogModels';
import { baseUrl } from '../../../msw-handlers';
import { EvalProviderENUM } from '@redbricksoftware/eval-svc-sdk/types';

const settings = {
  judgeModelProvider: EvalProviderENUM.ANTHROPIC,
  judgeModelId: 'claude-sonnet-4-6',
  ollamaBaseUrl: null,
  hasAnthropicKey: true,
  hasOpenaiKey: false,
  hasGeminiKey: false,
};

describe('SettingsPage', () => {
  it('renders settings once loaded', async () => {
    server.use(http.get(`${baseUrl}/settings`, () => HttpResponse.json(settings)));
    render(<SettingsPage />, { wrapper: makeWrapper() });
    await screen.findByDisplayValue('claude-sonnet-4-6');
    expect(screen.getByText('Default judge model')).toBeInTheDocument();
  });

  // quality: judgeModelId could be PATCHed empty, breaking the next eval run.
  // (Save also requires a change now — see the dirty-gating test below — so a
  // valid, changed model id is what enables the button.)
  it('disables Save when the judge model id is cleared', async () => {
    server.use(http.get(`${baseUrl}/settings`, () => HttpResponse.json(settings)));
    render(<SettingsPage />, { wrapper: makeWrapper() });

    const modelInput = (await screen.findByDisplayValue('claude-sonnet-4-6')) as HTMLInputElement;
    const saveBtn = screen.getByRole('button', { name: /save changes/i });

    // A valid, changed model id enables Save…
    fireEvent.change(modelInput, { target: { value: 'gpt-4o' } });
    expect(saveBtn).not.toBeDisabled();

    // …whitespace-only clears it back to invalid → disabled.
    fireEvent.change(modelInput, { target: { value: '   ' } });
    expect(saveBtn).toBeDisabled();

    // …a real value re-enables.
    fireEvent.change(modelInput, { target: { value: 'gpt-4o-mini' } });
    expect(saveBtn).not.toBeDisabled();
  });

  // settingspage-1-2 (LOW): Save must be disabled with no changes, so it can
  // never fire an empty no-op PATCH; a real change enables it.
  it('disables Save until a field changes, then enables it (no empty PATCH)', async () => {
    let patchCount = 0;
    server.use(
      http.get(`${baseUrl}/settings`, () => HttpResponse.json(settings)),
      http.patch(`${baseUrl}/settings`, async ({ request }) => {
        patchCount += 1;
        const body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ ...settings, ...body });
      }),
    );
    render(<SettingsPage />, { wrapper: makeWrapper() });
    await screen.findByDisplayValue('claude-sonnet-4-6');

    const saveBtn = screen.getByRole('button', { name: /save changes/i });
    // Fresh load, form matches server → not dirty → disabled.
    expect(saveBtn).toBeDisabled();

    // A change makes it dirty → enabled.
    const modelInput = screen.getByDisplayValue('claude-sonnet-4-6');
    fireEvent.change(modelInput, { target: { value: 'gpt-4o' } });
    expect(saveBtn).not.toBeDisabled();

    // Reverting to the exact server value goes back to clean → disabled (no PATCH).
    fireEvent.change(modelInput, { target: { value: 'claude-sonnet-4-6' } });
    expect(saveBtn).toBeDisabled();
    expect(patchCount).toBe(0);
  });

  // settingspage-1-1 (MED): react-query keeps mutation.isSuccess true until the
  // next mutate, so the green "Saved" text must be gated on cleanliness — it
  // shows after a save and disappears the moment the user edits again.
  it('shows "Saved" after a save and hides it once the form is edited again', async () => {
    server.use(
      http.get(`${baseUrl}/settings`, () => HttpResponse.json(settings)),
      http.patch(`${baseUrl}/settings`, async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ ...settings, ...body });
      }),
    );
    render(<SettingsPage />, { wrapper: makeWrapper() });

    const modelInput = (await screen.findByDisplayValue('claude-sonnet-4-6')) as HTMLInputElement;
    fireEvent.change(modelInput, { target: { value: 'gpt-4o' } });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    // Save succeeds → "Saved" appears (form is now clean vs the saved data).
    await screen.findByText('Saved');

    // Resuming editing makes the form dirty again → "Saved" must disappear.
    fireEvent.change(modelInput, { target: { value: 'gpt-4o-mini' } });
    await waitFor(() => expect(screen.queryByText('Saved')).toBeNull());
  });

  // settingspage-1-3 (LOW): a background refetch (window-focus) delivers a new
  // `data` reference; the adjust-during-render re-seed must NOT clobber a field
  // the user has edited but not yet saved.
  it('preserves an unsaved judge-model edit across a background settings refetch', async () => {
    let hits = 0;
    server.use(
      http.get(`${baseUrl}/settings`, () => {
        hits += 1;
        // The background reload reports a DIFFERENT server value for the field
        // the user is editing — the classic clobber scenario.
        return HttpResponse.json(
          hits === 1 ? settings : { ...settings, judgeModelId: 'server-changed-model' },
        );
      }),
    );
    const qc = makeQueryClient();
    render(<SettingsPage />, { wrapper: makeWrapper({ queryClient: qc }) });

    const modelInput = (await screen.findByDisplayValue('claude-sonnet-4-6')) as HTMLInputElement;
    fireEvent.change(modelInput, { target: { value: 'my-unsaved-edit' } });
    expect(modelInput.value).toBe('my-unsaved-edit');

    // Force a refetch — mimics react-query's refetch-on-window-focus.
    await qc.refetchQueries();

    // The unsaved edit survives; the incoming server value does NOT overwrite it.
    await waitFor(() => expect(hits).toBeGreaterThan(1));
    expect(screen.getByDisplayValue('my-unsaved-edit')).toBeInTheDocument();
    expect(screen.queryByDisplayValue('server-changed-model')).toBeNull();
  });

  // quality (E17): Clear must be distinct from Replace/Set. Clear marks the key
  // for removal and PATCHes null on Save; Replace/Set opens the editor.
  it('clears a stored key by PATCHing null when Clear is used', async () => {
    let patched: Record<string, unknown> | null = null;
    server.use(
      http.get(`${baseUrl}/settings`, () => HttpResponse.json(settings)),
      http.patch(`${baseUrl}/settings`, async ({ request }) => {
        patched = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ ...settings, ...patched });
      }),
    );
    render(<SettingsPage />, { wrapper: makeWrapper() });
    await screen.findByDisplayValue('claude-sonnet-4-6');

    // Anthropic is the only stored key, so exactly one Clear button is present.
    fireEvent.click(screen.getByRole('button', { name: /clear stored key: anthropic/i }));
    // The "will be cleared on Save" notice appears (distinct from edit state).
    expect(screen.getByText(/will be removed when you click save/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    await waitFor(() => expect(patched).not.toBeNull());
    expect(patched!.anthropicApiKey).toBeNull();
  });

  it('Replace opens an editor and does not clear the key on its own', async () => {
    let patched: Record<string, unknown> | null = null;
    server.use(
      http.get(`${baseUrl}/settings`, () => HttpResponse.json(settings)),
      http.patch(`${baseUrl}/settings`, async ({ request }) => {
        patched = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ ...settings, ...patched });
      }),
    );
    render(<SettingsPage />, { wrapper: makeWrapper() });
    const modelInput = (await screen.findByDisplayValue('claude-sonnet-4-6')) as HTMLInputElement;

    // Replace opens the password editor (no clear notice). Anthropic is the
    // only stored key so it's the only Replace button.
    fireEvent.click(screen.getByRole('button', { name: /^replace$/i }));
    expect(screen.queryByText(/will be removed when you click save/i)).toBeNull();
    expect(screen.getByPlaceholderText(/enter new key/i)).toBeInTheDocument();

    // An empty editor is not a change on its own, so make an unrelated dirty
    // edit to enable Save (settingspage-1-2). Saving with the empty editor must
    // still NOT send anthropicApiKey at all…
    fireEvent.change(modelInput, { target: { value: 'gpt-4o' } });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    await waitFor(() => expect(patched).not.toBeNull());
    expect('anthropicApiKey' in patched!).toBe(false);
    // …while the real change is present.
    expect(patched!.judgeModelId).toBe('gpt-4o');
  });

  // settingspage-1-4 (a): changing the judge-provider <select> must land in the
  // PATCH body as judgeModelProvider (a primary write path with no prior test).
  it('sends the selected judge provider in the PATCH body', async () => {
    let patched: Record<string, unknown> | null = null;
    server.use(
      http.get(`${baseUrl}/settings`, () => HttpResponse.json(settings)),
      http.patch(`${baseUrl}/settings`, async ({ request }) => {
        patched = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ ...settings, ...patched });
      }),
    );
    render(<SettingsPage />, { wrapper: makeWrapper() });
    await screen.findByDisplayValue('claude-sonnet-4-6');

    // The judge provider is the only <select> on the page.
    fireEvent.change(screen.getByRole('combobox'), {
      target: { value: EvalProviderENUM.OPENAI },
    });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => expect(patched).not.toBeNull());
    expect(patched!.judgeModelProvider).toBe(EvalProviderENUM.OPENAI);
  });

  // settingspage-1-4 (b): the "Set" flow on a provider with NO stored key must
  // send the entered key string (hasOpenaiKey=false in the fixture).
  it('sends a newly entered key via the Set flow for an unstored provider', async () => {
    let patched: Record<string, unknown> | null = null;
    server.use(
      http.get(`${baseUrl}/settings`, () => HttpResponse.json(settings)),
      http.patch(`${baseUrl}/settings`, async ({ request }) => {
        patched = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ ...settings, ...patched });
      }),
    );
    render(<SettingsPage />, { wrapper: makeWrapper() });
    await screen.findByDisplayValue('claude-sonnet-4-6');

    // Anthropic is stored (renders "Replace"); OpenAI + Gemini are unstored
    // (render "Set"). OpenAI is the first "Set" in DOM order.
    const setButtons = screen.getAllByRole('button', { name: /^set$/i });
    expect(setButtons).toHaveLength(2);
    fireEvent.click(setButtons[0]);

    const keyInput = screen.getByPlaceholderText(/enter new key/i);
    fireEvent.change(keyInput, { target: { value: 'sk-openai-secret' } });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => expect(patched).not.toBeNull());
    expect(patched!.openaiApiKey).toBe('sk-openai-secret');
  });

  // M7: a failed save must show the PARSED server message ({code,message}),
  // not the raw axios "Request failed with status code 400".
  it('surfaces the parsed server error message on a failed save', async () => {
    server.use(
      http.get(`${baseUrl}/settings`, () => HttpResponse.json(settings)),
      http.patch(`${baseUrl}/settings`, () =>
        HttpResponse.json(
          { code: 'VALIDATION', message: 'judgeModelId must not be empty' },
          { status: 400 },
        ),
      ),
    );
    render(<SettingsPage />, { wrapper: makeWrapper() });

    // Ensure the form is submittable (judge model field non-empty).
    const modelInput = (await screen.findByDisplayValue('claude-sonnet-4-6')) as HTMLInputElement;
    fireEvent.change(modelInput, { target: { value: 'gpt-4o' } });

    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    // The server's parsed message is shown…
    await screen.findByText('judgeModelId must not be empty');
    // …and the raw axios message is NOT.
    expect(screen.queryByText(/Request failed with status code 400/i)).toBeNull();
  });

  // EVALUI-TEST-009: the Ollama base URL round-trip is SSRF-relevant (it drives
  // the eval-svc Ollama probe), so pin that an edit lands in the PATCH body and
  // that emptying a stored value clears it to null.
  it('includes ollamaBaseUrl in the PATCH body when edited', async () => {
    let patched: Record<string, unknown> | null = null;
    server.use(
      http.get(`${baseUrl}/settings`, () => HttpResponse.json(settings)),
      http.patch(`${baseUrl}/settings`, async ({ request }) => {
        patched = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ ...settings, ...patched });
      }),
    );
    render(<SettingsPage />, { wrapper: makeWrapper() });
    await screen.findByDisplayValue('claude-sonnet-4-6');

    const ollamaInput = screen.getByPlaceholderText('http://localhost:11434');
    fireEvent.change(ollamaInput, {
      target: { value: 'http://ollama.internal:11434' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => expect(patched).not.toBeNull());
    expect(patched!.ollamaBaseUrl).toBe('http://ollama.internal:11434');
  });

  it('clears ollamaBaseUrl to null when a stored value is emptied', async () => {
    const stored = { ...settings, ollamaBaseUrl: 'http://ollama.internal:11434' };
    let patched: Record<string, unknown> | null = null;
    server.use(
      http.get(`${baseUrl}/settings`, () => HttpResponse.json(stored)),
      http.patch(`${baseUrl}/settings`, async ({ request }) => {
        patched = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ ...stored, ...patched });
      }),
    );
    render(<SettingsPage />, { wrapper: makeWrapper() });

    const ollamaInput = (await screen.findByDisplayValue(
      'http://ollama.internal:11434',
    )) as HTMLInputElement;
    fireEvent.change(ollamaInput, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => expect(patched).not.toBeNull());
    expect(patched!.ollamaBaseUrl).toBeNull();
  });

  it('does not PATCH at all when the judge model id is empty', async () => {
    let patchCount = 0;
    let patched: Record<string, unknown> | null = null;
    server.use(
      http.get(`${baseUrl}/settings`, () => HttpResponse.json(settings)),
      http.patch(`${baseUrl}/settings`, async ({ request }) => {
        patchCount += 1;
        patched = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ ...settings, ...patched });
      }),
    );
    render(<SettingsPage />, { wrapper: makeWrapper() });
    const modelInput = (await screen.findByDisplayValue('claude-sonnet-4-6')) as HTMLInputElement;
    fireEvent.change(modelInput, { target: { value: '' } });

    // Attempt to submit the form directly (button is disabled, but guard the path).
    fireEvent.submit(modelInput.closest('form')!);

    // Affirmatively assert NO PATCH fired — the prior conditional `if (patched)`
    // passed vacuously when the guard correctly suppressed the request (03-F5).
    await new Promise((r) => setTimeout(r, 50));
    expect(patchCount).toBe(0);
    expect(patched).toBeNull();
  });

  it('asks for the models again after a save, as they depend on the keys (eval-svc-ui-001-05, eval-svc-ui-004-05)', async () => {
    let catalogRequests = 0;
    server.use(
      http.get(`${baseUrl}/settings`, () => HttpResponse.json(settings)),
      http.patch(`${baseUrl}/settings`, () => HttpResponse.json({ ...settings, judgeModelId: 'claude-other' })),
      http.get(`${baseUrl}/catalog/models`, () => {
        catalogRequests += 1;
        return HttpResponse.json({ providers: [] });
      }),
    );
    function Catalog() {
      useCatalogModels();
      return null;
    }
    render(<><Catalog /><SettingsPage /></>, { wrapper: makeWrapper() });
    fireEvent.change(await screen.findByDisplayValue('claude-sonnet-4-6'), { target: { value: 'claude-other' } });
    await waitFor(() => expect(catalogRequests).toBeGreaterThan(0));
    const before = catalogRequests;
    fireEvent.click(screen.getByRole('button', { name: /^save/i }));
    await waitFor(() => expect(catalogRequests).toBe(before + 1));
  });

  it('displays model-family names alongside provider labels', async () => {
    server.use(http.get(`${baseUrl}/settings`, () => HttpResponse.json(settings)));
    render(<SettingsPage />, { wrapper: makeWrapper() });
    await screen.findByText('Anthropic (Claude) API key');
    expect(screen.getByText('OpenAI (GPT) API key')).toBeInTheDocument();
    expect(screen.getByText('Google (Gemini) API key')).toBeInTheDocument();
  });

  it('tests a stored provider key via POST /settings/test-provider and shows success', async () => {
    let body: Record<string, unknown> | null = null;
    server.use(
      http.get(`${baseUrl}/settings`, () => HttpResponse.json(settings)),
      http.post(`${baseUrl}/settings/test-provider`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          provider: EvalProviderENUM.ANTHROPIC,
          ok: true,
          latencyMs: 85,
          message: 'API key is valid',
        });
      }),
    );
    render(<SettingsPage />, { wrapper: makeWrapper() });
    await screen.findByText('Anthropic (Claude) API key');

    fireEvent.click(
      screen.getByRole('button', { name: /Test Anthropic \(Claude\) API key/i }),
    );

    await screen.findByText(/API key is valid \(85ms\)/i);
    expect(body).toEqual({ provider: EvalProviderENUM.ANTHROPIC });
  });

  it('shows an error alert when testing a provider key fails', async () => {
    server.use(
      http.get(`${baseUrl}/settings`, () => HttpResponse.json(settings)),
      http.post(`${baseUrl}/settings/test-provider`, () =>
        HttpResponse.json({
          provider: EvalProviderENUM.ANTHROPIC,
          ok: false,
          latencyMs: 60,
          message: 'Invalid API key (HTTP 401)',
        }),
      ),
    );
    render(<SettingsPage />, { wrapper: makeWrapper() });
    await screen.findByText('Anthropic (Claude) API key');

    fireEvent.click(
      screen.getByRole('button', { name: /Test Anthropic \(Claude\) API key/i }),
    );

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Invalid API key (HTTP 401)');
  });

  it('lets users test a newly typed unsaved key before saving and clears status on edit', async () => {
    let body: Record<string, unknown> | null = null;
    server.use(
      http.get(`${baseUrl}/settings`, () => HttpResponse.json(settings)),
      http.post(`${baseUrl}/settings/test-provider`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          provider: EvalProviderENUM.OPENAI,
          ok: true,
          latencyMs: 55,
          message: 'API key is valid',
        });
      }),
    );
    render(<SettingsPage />, { wrapper: makeWrapper() });
    await screen.findByText('OpenAI (GPT) API key');

    // First "Set" button is OpenAI (hasOpenaiKey=false).
    fireEvent.click(screen.getAllByRole('button', { name: /^set$/i })[0]);
    const input = screen.getByLabelText('OpenAI (GPT) API key');
    fireEvent.change(input, { target: { value: 'sk-new-key' } });

    fireEvent.click(
      screen.getByRole('button', { name: /Test OpenAI \(GPT\) API key/i }),
    );

    await screen.findByText(/API key is valid \(55ms\)/i);
    expect(body).toEqual({
      provider: EvalProviderENUM.OPENAI,
      apiKey: 'sk-new-key',
    });

    // Editing clears the prior validation status.
    fireEvent.change(input, { target: { value: 'sk-edited-key' } });
    await waitFor(() =>
      expect(screen.queryByText(/API key is valid/i)).toBeNull(),
    );
  });

  it('tests the Ollama connection using the entered base URL', async () => {
    let body: Record<string, unknown> | null = null;
    server.use(
      http.get(`${baseUrl}/settings`, () => HttpResponse.json(settings)),
      http.post(`${baseUrl}/settings/test-provider`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          provider: EvalProviderENUM.OLLAMA,
          ok: true,
          latencyMs: 12,
          message: 'Connected (1 model available)',
        });
      }),
    );
    render(<SettingsPage />, { wrapper: makeWrapper() });
    await screen.findByDisplayValue('claude-sonnet-4-6');

    const ollamaInput = screen.getByPlaceholderText('http://localhost:11434');
    fireEvent.change(ollamaInput, {
      target: { value: 'http://localhost:11434' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /Test Ollama connection/i }),
    );

    await screen.findByText(/Connected \(1 model available\) \(12ms\)/i);
    expect(body).toEqual({
      provider: EvalProviderENUM.OLLAMA,
      ollamaBaseUrl: 'http://localhost:11434',
    });
  });

  describe('judge model dropdown', () => {
    const richCatalog = {
      providers: [
        {
          provider: EvalProviderENUM.ANTHROPIC,
          configured: true,
          models: [
            { modelId: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6' },
            { modelId: 'claude-haiku-5-5', label: 'Claude Haiku 5.5' },
          ],
        },
        {
          provider: EvalProviderENUM.OPENAI,
          configured: true,
          models: [
            { modelId: 'gpt-6-luna', label: 'GPT-6 Luna' },
            { modelId: 'gpt-6.1-terra', label: 'GPT-6.1 Terra' },
          ],
        },
      ],
    };

    it('renders a dropdown of catalog models for the selected provider and saves selection', async () => {
      let patched: Record<string, unknown> | null = null;
      server.use(
        http.get(`${baseUrl}/settings`, () => HttpResponse.json(settings)),
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(richCatalog)),
        http.patch(`${baseUrl}/settings`, async ({ request }) => {
          patched = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json({ ...settings, ...patched });
        }),
      );
      render(<SettingsPage />, { wrapper: makeWrapper() });

      const modelSelect = (await screen.findByLabelText('Model ID')) as HTMLSelectElement;
      expect(modelSelect.tagName).toBe('SELECT');
      expect(modelSelect.value).toBe('claude-sonnet-4-6');

      fireEvent.change(modelSelect, { target: { value: 'claude-haiku-5-5' } });
      fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

      await waitFor(() => expect(patched).not.toBeNull());
      expect(patched!.judgeModelId).toBe('claude-haiku-5-5');
    });

    it('updates model options and auto-selects first model when switching provider', async () => {
      server.use(
        http.get(`${baseUrl}/settings`, () => HttpResponse.json(settings)),
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(richCatalog)),
      );
      render(<SettingsPage />, { wrapper: makeWrapper() });

      const providerSelect = (await screen.findByLabelText('Provider')) as HTMLSelectElement;
      await waitFor(() => {
        expect((screen.getByLabelText('Model ID') as HTMLSelectElement).tagName).toBe('SELECT');
      });

      fireEvent.change(providerSelect, { target: { value: EvalProviderENUM.OPENAI } });

      const modelSelect = screen.getByLabelText('Model ID') as HTMLSelectElement;
      expect(modelSelect.value).toBe('gpt-6-luna');
      expect(screen.getByRole('option', { name: /GPT-6\.1 Terra/i })).toBeInTheDocument();
      expect(screen.queryByRole('option', { name: /Claude Haiku 5\.5/i })).toBeNull();
    });

    it('allows switching to a custom model ID input and back to the dropdown', async () => {
      server.use(
        http.get(`${baseUrl}/settings`, () => HttpResponse.json(settings)),
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(richCatalog)),
      );
      render(<SettingsPage />, { wrapper: makeWrapper() });

      const modelSelect = (await screen.findByLabelText('Model ID')) as HTMLSelectElement;
      await waitFor(() => expect(modelSelect.tagName).toBe('SELECT'));

      fireEvent.change(modelSelect, { target: { value: '__custom__' } });

      const input = screen.getByLabelText('Model ID') as HTMLInputElement;
      expect(input.tagName).toBe('INPUT');
      fireEvent.change(input, { target: { value: 'my-custom-model' } });

      fireEvent.click(screen.getByRole('button', { name: /Choose from list/i }));
      expect((screen.getByLabelText('Model ID') as HTMLSelectElement).tagName).toBe('SELECT');
    });
  });
});
