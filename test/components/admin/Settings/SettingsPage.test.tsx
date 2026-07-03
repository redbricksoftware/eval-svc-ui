import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../../../setup';
import { makeWrapper } from '../../../test-utils';
import { SettingsPage } from '../../../../src/components/admin/Settings/SettingsPage';
import { baseUrl } from '../../../msw-handlers';
import { EvalProviderENUM } from '@kineticflux/shared-dto/enums/eval-provider.enum';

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
  });

  // quality: judgeModelId could be PATCHed empty, breaking the next eval run.
  it('disables Save when the judge model id is cleared', async () => {
    server.use(http.get(`${baseUrl}/settings`, () => HttpResponse.json(settings)));
    render(<SettingsPage />, { wrapper: makeWrapper() });

    const modelInput = (await screen.findByDisplayValue('claude-sonnet-4-6')) as HTMLInputElement;
    const saveBtn = screen.getByRole('button', { name: /save changes/i });
    expect(saveBtn).not.toBeDisabled();

    fireEvent.change(modelInput, { target: { value: '   ' } });
    expect(saveBtn).toBeDisabled();

    fireEvent.change(modelInput, { target: { value: 'gpt-4o' } });
    expect(saveBtn).not.toBeDisabled();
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
    await screen.findByDisplayValue('claude-sonnet-4-6');

    // Replace opens the password editor (no clear notice). Anthropic is the
    // only stored key so it's the only Replace button.
    fireEvent.click(screen.getByRole('button', { name: /^replace$/i }));
    expect(screen.queryByText(/will be removed when you click save/i)).toBeNull();
    expect(screen.getByPlaceholderText(/enter new key/i)).toBeInTheDocument();

    // Saving with an empty editor must NOT send anthropicApiKey at all.
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    await waitFor(() => expect(patched).not.toBeNull());
    expect('anthropicApiKey' in patched!).toBe(false);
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
});
