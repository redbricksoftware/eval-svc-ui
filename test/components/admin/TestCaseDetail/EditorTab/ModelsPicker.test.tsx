import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../../../setup';
import { makeWrapper } from '../../../../test-utils';
import { ModelsPicker } from '../../../../../src/components/admin/TestCaseDetail/EditorTab/ModelsPicker';
import { EvalProviderENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-provider.enum';
import type { ModelSelectionDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/model-selection.dto';
import { baseUrl } from '../../../../msw-handlers';

const anthropicModel: ModelSelectionDTO = {
  provider: EvalProviderENUM.ANTHROPIC,
  modelId: 'claude-3-5-sonnet',
};
const openaiModel: ModelSelectionDTO = {
  provider: EvalProviderENUM.OPENAI,
  modelId: 'gpt-4o',
};

const catalogResponse = {
  providers: [
    {
      provider: EvalProviderENUM.ANTHROPIC,
      configured: true,
      models: [{ modelId: 'claude-3-5-sonnet', label: 'Claude 3.5 Sonnet' }],
    },
    {
      provider: EvalProviderENUM.OPENAI,
      configured: false,
      models: [{ modelId: 'gpt-4o', label: 'GPT-4o' }],
    },
  ],
};

describe('ModelsPicker', () => {
  it('renders selected model chips', () => {
    render(
      <ModelsPicker
        value={[anthropicModel]}
        onChange={vi.fn()}
      />,
      { wrapper: makeWrapper() },
    );
    expect(screen.getByText('claude-3-5-sonnet')).toBeTruthy();
  });

  it('removes a model when the × button is clicked', () => {
    const onChange = vi.fn();
    render(
      <ModelsPicker
        value={[anthropicModel, openaiModel]}
        onChange={onChange}
      />,
      { wrapper: makeWrapper() },
    );
    const removeBtn = screen.getByLabelText(/Remove.*claude/i);
    fireEvent.click(removeBtn);
    expect(onChange).toHaveBeenCalledWith([openaiModel]);
  });

  it('opens dropdown when Add model button is clicked', async () => {
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
    );
    render(
      <ModelsPicker value={[]} onChange={vi.fn()} />,
      { wrapper: makeWrapper() },
    );
    fireEvent.click(screen.getByText('+ Add model'));
    await waitFor(() => {
      expect(screen.getByRole('listbox')).toBeTruthy();
    });
  });

  it('shows unconfigured providers as greyed out', async () => {
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
    );
    render(
      <ModelsPicker value={[]} onChange={vi.fn()} />,
      { wrapper: makeWrapper() },
    );
    fireEvent.click(screen.getByText('+ Add model'));
    await waitFor(() => {
      expect(screen.getByText(/API key not configured/i)).toBeTruthy();
    });
  });

  it('adds a model when clicked in dropdown', async () => {
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
    );
    const onChange = vi.fn();
    render(
      <ModelsPicker value={[]} onChange={onChange} />,
      { wrapper: makeWrapper() },
    );
    fireEvent.click(screen.getByText('+ Add model'));
    await waitFor(() => {
      const claudeBtn = screen.getByRole('option', { name: /Claude 3\.5 Sonnet/i });
      fireEvent.click(claudeBtn);
    });
    expect(onChange).toHaveBeenCalledWith([
      { provider: EvalProviderENUM.ANTHROPIC, modelId: 'claude-3-5-sonnet' },
    ]);
  });

  it('prevents duplicate model selection', async () => {
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
    );
    const onChange = vi.fn();
    render(
      <ModelsPicker value={[anthropicModel]} onChange={onChange} />,
      { wrapper: makeWrapper() },
    );
    fireEvent.click(screen.getByText('+ Add model'));
    await waitFor(() => {
      const claudeOption = screen.getByRole('option', { name: /Claude 3\.5 Sonnet/i });
      // Should be disabled (already added)
      expect(claudeOption).toBeDisabled();
    });
  });

  it('closes the dropdown when Escape is pressed', async () => {
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
    );
    const user = userEvent.setup();
    render(
      <ModelsPicker value={[]} onChange={vi.fn()} />,
      { wrapper: makeWrapper() },
    );
    // user.click focuses the trigger button (which lives inside the dropdown
    // container that owns the Escape handler), so the keystroke is delivered
    // there. fireEvent.click would leave focus on <body> and the key wouldn't
    // reach the handler.
    await user.click(screen.getByText('+ Add model'));
    await waitFor(() => {
      expect(screen.getByRole('listbox')).toBeTruthy();
    });
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).toBeNull();
    });
  });

  it('shows error message when error prop is provided', () => {
    render(
      <ModelsPicker
        value={[]}
        onChange={vi.fn()}
        error="At least one model is required"
      />,
      { wrapper: makeWrapper() },
    );
    expect(screen.getByText('At least one model is required')).toBeTruthy();
  });

  it('shows inline catalog error state with retry when catalog request fails', async () => {
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.error()),
    );
    render(
      <ModelsPicker value={[]} onChange={vi.fn()} />,
      { wrapper: makeWrapper() },
    );
    // Inline error appears outside the dropdown without needing to open it
    await waitFor(() => {
      expect(screen.getByRole('alert', { hidden: false })).toBeTruthy();
    });
    expect(screen.getByText(/Couldn't load model catalog/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Retry/i })).toBeTruthy();
  });

  it('shows in-dropdown error state with retry when dropdown is opened after catalog failure', async () => {
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.error()),
    );
    render(
      <ModelsPicker value={[]} onChange={vi.fn()} />,
      { wrapper: makeWrapper() },
    );
    await waitFor(() => {
      expect(screen.getByText(/Couldn't load model catalog/i)).toBeTruthy();
    });
    fireEvent.click(screen.getByText('+ Add model'));
    // In-dropdown alert is also present after opening
    const alerts = screen.getAllByRole('alert');
    expect(alerts.length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('button', { name: /Retry/i }).length).toBeGreaterThanOrEqual(1);
  });
});
