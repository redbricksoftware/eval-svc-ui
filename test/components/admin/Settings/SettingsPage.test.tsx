import React from 'react';
import { describe, it, expect, vi } from 'vitest';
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

  it('does not PATCH an empty judge model id', async () => {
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
    fireEvent.change(modelInput, { target: { value: '' } });

    // Attempt to submit the form directly (button is disabled, but guard the path).
    fireEvent.submit(modelInput.closest('form')!);

    // Give any async mutation a tick; assert no PATCH with empty judgeModelId.
    await new Promise((r) => setTimeout(r, 50));
    if (patched) {
      expect(patched.judgeModelId).not.toBe('');
    }
  });
});
