import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../setup';
import { makeWrapper } from '../../test-utils';
import { EvalAssistantDrawer } from '../../../src/components/admin/AiCopilot/EvalAssistantDrawer';

function makeSseResponse(lines: string[]) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      for (const line of lines) {
        controller.enqueue(encoder.encode(`${line}\n`));
      }
      controller.close();
    },
  });
  return new Response(stream, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream' },
  });
}

describe('EvalAssistantDrawer', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders nothing when closed', () => {
    const { container } = render(
      <EvalAssistantDrawer open={false} onClose={() => {}} />,
      { wrapper: makeWrapper() },
    );
    expect(container.innerHTML).toBe('');
  });

  it('shows unconfigured notice and disables input when copilot is disabled', async () => {
    server.use(
      http.get('http://test.local/api/ai/status', () =>
        HttpResponse.json({
          enabled: false,
          provider: 'OPENAI',
          model: 'gpt-4o',
        }),
      ),
    );

    render(<EvalAssistantDrawer open onClose={() => {}} />, {
      wrapper: makeWrapper(),
    });

    expect(screen.getByRole('dialog', { name: 'Eval AI Copilot' })).toBeInTheDocument();
    expect(await screen.findByText('OPENAI / gpt-4o')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/Settings/i);
    expect(screen.getByRole('textbox', { name: /Message for Eval AI Copilot/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
  });

  it('shows an error alert when status request fails', async () => {
    server.use(
      http.get('http://test.local/api/ai/status', () =>
        HttpResponse.json({ message: 'boom' }, { status: 500 }),
      ),
    );

    render(<EvalAssistantDrawer open onClose={() => {}} />, {
      wrapper: makeWrapper(),
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't check copilot status.",
    );
  });

  it('sends a message, streams text deltas and tool chips, and clears history', async () => {
    const user = userEvent.setup();
    server.use(
      http.get('http://test.local/api/ai/status', () =>
        HttpResponse.json({
          enabled: true,
          provider: 'ANTHROPIC',
          model: 'claude-sonnet-4-6',
        }),
      ),
    );

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      makeSseResponse([
        'data: {"type":"tool-input-available","toolCallId":"c1","toolName":"list_runs"}',
        'data: {"type":"tool-output-available","toolCallId":"c1"}',
        'data: {"type":"text-delta","delta":"All 3 runs "}',
        'data: {"type":"text-delta","delta":"passed."}',
        'data: [DONE]',
      ]),
    );

    render(<EvalAssistantDrawer open onClose={() => {}} />, {
      wrapper: makeWrapper(),
    });

    const input = await screen.findByRole('textbox', { name: /Message for Eval AI Copilot/i });
    await waitFor(() => expect(input).not.toBeDisabled());

    await user.type(input, 'Summarize latest runs');
    await user.click(screen.getByRole('button', { name: 'Send' }));

    expect(await screen.findByText('Summarize latest runs')).toBeInTheDocument();
    expect(await screen.findByText('All 3 runs passed.')).toBeInTheDocument();
    const chip = screen.getByText('list_runs').closest('span[data-state]');
    expect(chip).toHaveAttribute('data-state', 'done');
    expect(chip).toHaveTextContent('done');

    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.queryByText('Summarize latest runs')).not.toBeInTheDocument();
    expect(screen.queryByText('All 3 runs passed.')).not.toBeInTheDocument();
  });

  it('allows stopping an active stream without showing an error alert', async () => {
    const user = userEvent.setup();
    server.use(
      http.get('http://test.local/api/ai/status', () =>
        HttpResponse.json({
          enabled: true,
          provider: 'ANTHROPIC',
          model: 'claude-sonnet-4-6',
        }),
      ),
    );

    vi.spyOn(globalThis, 'fetch').mockImplementationOnce((_url, init) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const err = new Error('aborted');
          err.name = 'AbortError';
          reject(err);
        });
      });
    });

    render(<EvalAssistantDrawer open onClose={() => {}} />, {
      wrapper: makeWrapper(),
    });

    const input = await screen.findByRole('textbox', { name: /Message for Eval AI Copilot/i });
    await waitFor(() => expect(input).not.toBeDisabled());

    await user.type(input, 'Slow question');
    await user.click(screen.getByRole('button', { name: 'Send' }));

    const stopBtn = await screen.findByRole('button', { name: 'Stop' });
    await user.click(stopBtn);

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument(),
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('displays stream error events and thrown request errors', async () => {
    const user = userEvent.setup();
    server.use(
      http.get('http://test.local/api/ai/status', () =>
        HttpResponse.json({
          enabled: true,
          provider: 'ANTHROPIC',
          model: 'claude-sonnet-4-6',
        }),
      ),
    );

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        makeSseResponse(['data: {"type":"error","errorText":"Model overloaded"}']),
      )
      .mockRejectedValueOnce(new Error('Network down'));

    render(<EvalAssistantDrawer open onClose={() => {}} />, {
      wrapper: makeWrapper(),
    });

    const input = await screen.findByRole('textbox', { name: /Message for Eval AI Copilot/i });
    await waitFor(() => expect(input).not.toBeDisabled());

    await user.type(input, 'First');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Model overloaded');

    await user.type(input, 'Second');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Network down');
  });

  it('closes via Close button and Escape key', async () => {
    const onClose = vi.fn();
    server.use(
      http.get('http://test.local/api/ai/status', () =>
        HttpResponse.json({
          enabled: true,
          provider: 'ANTHROPIC',
          model: 'claude-sonnet-4-6',
        }),
      ),
    );

    render(<EvalAssistantDrawer open onClose={onClose} />, {
      wrapper: makeWrapper(),
    });

    fireEvent.click(screen.getByRole('button', { name: /Close Eval AI Copilot/i }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
