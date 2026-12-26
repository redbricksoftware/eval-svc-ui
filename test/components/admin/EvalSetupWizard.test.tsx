import { describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router';
import { server } from '../../setup';
import { makeWrapper } from '../../test-utils';
import { EvalSetupWizard } from '../../../src/components/admin/SetupWizard/EvalSetupWizard';

const SETTINGS_URL = 'http://test.local/api/settings';
const CATALOG_URL = 'http://test.local/api/catalog/models';

const baseSettings = {
  judgeModelProvider: 'ANTHROPIC',
  judgeModelId: 'claude-sonnet-4-6',
  ollamaBaseUrl: null,
  hasAnthropicKey: true,
  hasOpenaiKey: false,
  hasGeminiKey: false,
};

const baseCatalog = {
  providers: [
    {
      provider: 'ANTHROPIC',
      models: [
        { modelId: 'claude-sonnet-4-6', displayName: 'Claude Sonnet 4.6' },
      ],
    },
    {
      provider: 'OPENAI',
      models: [{ modelId: 'gpt-5-mini', displayName: 'GPT-5 Mini' }],
    },
  ],
};

describe('EvalSetupWizard', () => {
  it('shows loading and error/retry states for settings', async () => {
    let fail = true;
    server.use(
      http.get(SETTINGS_URL, () =>
        fail
          ? HttpResponse.json({ message: 'boom' }, { status: 500 })
          : HttpResponse.json(baseSettings),
      ),
      http.get(CATALOG_URL, () => HttpResponse.json(baseCatalog)),
    );
    render(<EvalSetupWizard basePath="/admin/eval" />, {
      wrapper: makeWrapper({ initialEntries: ['/admin/eval/wizard'] }),
    });
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/couldn't load settings/i);

    fail = false;
    await userEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(await screen.findByTestId('eval-setup-wizard')).toBeInTheDocument();
  });

  it('walks through all 3 steps, tests a provider, switches template, saves dirty settings, creates test case, runs it, and navigates', async () => {
    let patchBody: unknown = null;
    let createdBody: unknown = null;
    let runCalled = false;

    server.use(
      http.get(SETTINGS_URL, () => HttpResponse.json(baseSettings)),
      http.get(CATALOG_URL, () => HttpResponse.json(baseCatalog)),
      http.post(`${SETTINGS_URL}/test-provider`, () =>
        HttpResponse.json({ ok: true, message: 'Connected (120ms)', latencyMs: 120 }),
      ),
      http.patch(SETTINGS_URL, async ({ request }) => {
        patchBody = await request.json();
        return HttpResponse.json({ ...baseSettings, hasOpenaiKey: true });
      }),
      http.post('http://test.local/api/test-cases', async ({ request }) => {
        createdBody = await request.json();
        return HttpResponse.json({ id: 'tc-new-1', name: 'onboarding-json-exact' });
      }),
      http.post('http://test.local/api/test-cases/tc-new-1/run', () => {
        runCalled = true;
        return HttpResponse.json({ runId: 'run-1' }, { status: 202 });
      }),
    );

    render(
      <Routes>
        <Route path="/admin/eval/wizard" element={<EvalSetupWizard basePath="/admin/eval" />} />
        <Route path="/admin/eval/:id" element={<div data-testid="detail-landing">Detail Landing</div>} />
      </Routes>,
      { wrapper: makeWrapper({ initialEntries: ['/admin/eval/wizard'] }) },
    );

    expect(await screen.findByText('Ready')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('OpenAI (GPT)'), 'sk-test-openai-key');
    const testButtons = screen.getAllByRole('button', { name: /test connection/i });
    await userEvent.click(testButtons[1]!);
    expect(await screen.findByText('Connected (120ms)')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /^next$/i }));

    // Step 2: switch to Exact template, validate missing models first
    await userEvent.selectOptions(screen.getByLabelText(/quick-start template/i), 'exact');
    await userEvent.click(screen.getByRole('button', { name: /^next$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/select at least one model/i);

    // Validate invalid JSON
    await userEvent.click(screen.getByLabelText('ANTHROPIC/claude-sonnet-4-6'));
    const jsonBox = screen.getByLabelText(/expected json/i);
    await userEvent.clear(jsonBox);
    await userEvent.type(jsonBox, '{{{{bad json');
    await userEvent.click(screen.getByRole('button', { name: /^next$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/valid json/i);

    await userEvent.clear(jsonBox);
    await userEvent.type(jsonBox, '{{{{}}'.slice(0, 2) + '"customer":"Acme"}');
    await userEvent.click(screen.getByRole('button', { name: /^next$/i }));

    // Step 3: Review & Apply & Run
    expect(await screen.findByText(/settings changes will be saved/i)).toBeInTheDocument();
    expect(screen.getByText(/onboarding-json-exact/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /apply & run/i }));

    await waitFor(() => expect(screen.getByTestId('detail-landing')).toBeInTheDocument());
    expect(patchBody).toEqual({ openaiApiKey: 'sk-test-openai-key' });
    expect(createdBody).toMatchObject({
      name: 'onboarding-json-exact',
      evalType: 'JSON_EXACT',
      expectedJson: { customer: 'Acme' },
      tags: ['smoke'],
      models: [{ provider: 'ANTHROPIC', modelId: 'claude-sonnet-4-6' }],
    });
    expect(runCalled).toBe(true);
  });

  it('reuses existing settings without PATCH when unchanged and surfaces apply errors cleanly', async () => {
    let patched = false;
    server.use(
      http.get(SETTINGS_URL, () => HttpResponse.json(baseSettings)),
      http.get(CATALOG_URL, () => HttpResponse.json(baseCatalog)),
      http.patch(SETTINGS_URL, () => {
        patched = true;
        return HttpResponse.json(baseSettings);
      }),
      http.post('http://test.local/api/test-cases', () =>
        HttpResponse.json({ message: 'Quota exceeded' }, { status: 429 }),
      ),
    );

    render(<EvalSetupWizard basePath="/admin/eval" />, {
      wrapper: makeWrapper({ initialEntries: ['/admin/eval/wizard'] }),
    });
    await screen.findByTestId('eval-setup-wizard');
    await userEvent.click(screen.getByRole('button', { name: /^next$/i }));
    await userEvent.click(screen.getByLabelText('OPENAI/gpt-5-mini'));
    await userEvent.click(screen.getByRole('button', { name: /^next$/i }));

    expect(await screen.findByText(/will be reused/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /apply & run/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/quota exceeded/i);
    expect(patched).toBe(false);
  });

  it('validates judge model required on step 1 and name/prompts on step 2', async () => {
    server.use(
      http.get(SETTINGS_URL, () => HttpResponse.json({ ...baseSettings, judgeModelId: '' })),
      http.get(CATALOG_URL, () => HttpResponse.json({ providers: [] })),
    );
    render(<EvalSetupWizard basePath="/admin/eval" />, {
      wrapper: makeWrapper({ initialEntries: ['/admin/eval/wizard'] }),
    });
    await screen.findByTestId('eval-setup-wizard');
    await userEvent.click(screen.getByRole('button', { name: /^next$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/judge model id/i);

    await userEvent.type(screen.getByLabelText(/judge model/i), 'claude-sonnet-4-6');
    await userEvent.click(screen.getByRole('button', { name: /^next$/i }));

    await userEvent.clear(screen.getByLabelText(/test case name/i));
    await userEvent.click(screen.getByRole('button', { name: /^next$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/test case name/i);

    await userEvent.type(screen.getByLabelText(/test case name/i), 'tc-1');
    await userEvent.clear(screen.getByLabelText(/system prompt/i));
    await userEvent.click(screen.getByRole('button', { name: /^next$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/system prompt and user prompt/i);
  });

  it('shows provider test failure message and supports navigating back via step pills', async () => {
    server.use(
      http.get(SETTINGS_URL, () => HttpResponse.json(baseSettings)),
      http.get(CATALOG_URL, () => HttpResponse.json(baseCatalog)),
      http.post(`${SETTINGS_URL}/test-provider`, () =>
        HttpResponse.json({ message: 'Invalid API key' }, { status: 400 }),
      ),
    );
    render(<EvalSetupWizard basePath="/admin/eval" />, {
      wrapper: makeWrapper({ initialEntries: ['/admin/eval/wizard'] }),
    });
    await screen.findByTestId('eval-setup-wizard');
    await userEvent.click(screen.getAllByRole('button', { name: /test connection/i })[0]!);
    expect(await screen.findByRole('status')).toHaveTextContent(/invalid api key/i);

    // Switch judge provider to OPENAI (auto-picks first model)
    await userEvent.selectOptions(screen.getByLabelText(/judge provider/i), 'OPENAI');
    await userEvent.click(screen.getByRole('button', { name: /^next$/i }));
    await userEvent.click(screen.getByRole('button', { name: /1\. Providers & Judge/i }));
    expect(screen.getByLabelText(/judge provider/i)).toHaveValue('OPENAI');
  });
});
