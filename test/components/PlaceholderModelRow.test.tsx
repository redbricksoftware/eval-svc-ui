import React from 'react';
import { describe, it, expect } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../setup';
import { renderWithProviders } from '../test-utils';
import { RunResultsView } from '../../src/components/admin/TestCaseDetail/ResultsTab/RunResultsView';

const RUN_COMPLETED = {
  id: 'run1', testCaseId: 'tc1', testCaseSnapshot: {}, kind: 'MANUAL',
  triggeredByUserId: null, status: 'COMPLETED',
  totalCells: 1, completedCells: 1, passedCells: 1, failedCells: 0, erroredCells: 0,
  totalCostUsd: 0.01, startedAt: '2026-05-22T00:00:00Z', completedAt: '2026-05-22T00:01:00Z', createdAt: '2026-05-22T00:00:00Z',
};

const CELL_ANTHROPIC = {
  id: 'cell-a', runId: 'run1', provider: 'ANTHROPIC', modelId: 'claude-3', status: 'PASSED',
  capturedOutput: '', capturedJson: {}, judgeVerdict: null, diffSummary: null,
  tokensIn: 1, tokensOut: 1, latencyMs: 10, costUsd: 0.001,
  errorCode: null, errorMessage: null, attempt: 0,
  createdAt: '2026-05-22T00:00:00Z', completedAt: '2026-05-22T00:00:10Z',
};

const TC_TWO_MODELS = {
  id: 'tc1', name: 't', description: null, systemPrompt: 's', userPrompt: 'u', inputData: '',
  evalType: 'JSON_EXACT', expectedJson: {}, evalPrompt: null,
  models: [
    { provider: 'ANTHROPIC', modelId: 'claude-3' },
    { provider: 'OLLAMA', modelId: 'qwen3.6:latest' },
  ],
  fieldOverrides: null, tags: [], enabled: true,
  createdBy: null, updatedBy: null,
  createdAt: '2026-05-22T00:00:00Z', updatedAt: '2026-05-22T00:00:00Z',
};

function stubReads(latestRunId: string | null = 'run1') {
  server.use(
    http.get('http://test.local/api/runs/run1', () => HttpResponse.json(RUN_COMPLETED)),
    http.get('http://test.local/api/runs/run1/cells', () =>
      HttpResponse.json({ items: [CELL_ANTHROPIC] }),
    ),
    http.get('http://test.local/api/test-cases/tc1', () => HttpResponse.json(TC_TWO_MODELS)),
    http.get('http://test.local/api/test-cases/tc1/runs/latest', () =>
      HttpResponse.json(latestRunId ? { ...RUN_COMPLETED, id: latestRunId } : null),
    ),
    http.get('http://test.local/api/runs/run1/events', () => new Response('', { status: 200 })),
  );
}

describe('PlaceholderModelRow', () => {
  it('shows a Run button on the latest run, clicking it POSTs to /runs/:id/cells', async () => {
    stubReads('run1');
    let posted: unknown = null;
    server.use(
      http.post('http://test.local/api/runs/run1/cells', async ({ request }) => {
        posted = await request.json();
        return HttpResponse.json(
          { ...CELL_ANTHROPIC, provider: 'OLLAMA', modelId: 'qwen3.6:latest', status: 'PENDING' },
          { status: 201 },
        );
      }),
    );

    renderWithProviders(<RunResultsView runId="run1" testCaseId="tc1" />);
    const placeholderRunButton = await screen.findByRole('button', {
      name: /Run OLLAMA\/qwen3\.6:latest/i,
    });
    await userEvent.click(placeholderRunButton);

    await waitFor(() =>
      expect(posted).toEqual({ provider: 'OLLAMA', modelId: 'qwen3.6:latest' }),
    );
  });

  it('hides the Run button on a historical run and explains why', async () => {
    stubReads('run-newer');
    renderWithProviders(<RunResultsView runId="run1" testCaseId="tc1" />);
    await screen.findByText('qwen3.6:latest');
    expect(
      screen.queryByRole('button', { name: /Run OLLAMA\/qwen3\.6:latest/i }),
    ).not.toBeInTheDocument();
    // The hint is the only affordance explaining the missing button — it must
    // actually render on a resolved historical run.
    expect(screen.getByText(/Add this model and re-run to test it/i)).toBeInTheDocument();
  });

  it('renders NEITHER the Run button nor the historical hint while the latest-run query is in flight', async () => {
    server.use(
      http.get('http://test.local/api/runs/run1', () => HttpResponse.json(RUN_COMPLETED)),
      http.get('http://test.local/api/runs/run1/cells', () =>
        HttpResponse.json({ items: [CELL_ANTHROPIC] }),
      ),
      http.get('http://test.local/api/test-cases/tc1', () => HttpResponse.json(TC_TWO_MODELS)),
      // Hang the latest-run lookup: whether run1 is the latest is UNKNOWN.
      http.get(
        'http://test.local/api/test-cases/tc1/runs/latest',
        () => new Promise<Response>(() => {}),
      ),
      http.get('http://test.local/api/runs/run1/events', () => new Response('', { status: 200 })),
    );

    renderWithProviders(<RunResultsView runId="run1" testCaseId="tc1" />);
    await screen.findByText('qwen3.6:latest');

    // Both affordances assert something we don't know yet: the button says
    // "this run is mutable", the hint says "this run is historical".
    expect(
      screen.queryByRole('button', { name: /Run OLLAMA\/qwen3\.6:latest/i }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/Add this model and re-run to test it/i)).not.toBeInTheDocument();
  });

  it('announces the placeholder row as a named listitem', async () => {
    stubReads('run1');
    renderWithProviders(<RunResultsView runId="run1" testCaseId="tc1" />);
    // The accessible name must be computed by the a11y tree, not just present
    // as an attribute on a role-less div (where ARIA prohibits author naming).
    expect(
      await screen.findByRole('listitem', { name: /Ollama\/qwen3\.6:latest Not yet tested/i }),
    ).toBeInTheDocument();
  });

  // Two-placeholder fixture: same shape as TC_TWO_MODELS but with NO cells, so
  // both rows render as placeholders. Used to exercise per-row isolation —
  // clicking Run on one row must not disable / contaminate the other.
  const TC_TWO_PLACEHOLDERS = {
    ...TC_TWO_MODELS,
    models: [
      { provider: 'OPENAI', modelId: 'gpt-4o' },
      { provider: 'OLLAMA', modelId: 'qwen3.6:latest' },
    ],
  };

  function stubTwoPlaceholders() {
    server.use(
      http.get('http://test.local/api/runs/run1', () => HttpResponse.json(RUN_COMPLETED)),
      http.get('http://test.local/api/runs/run1/cells', () =>
        HttpResponse.json({ items: [] }),
      ),
      http.get('http://test.local/api/test-cases/tc1', () =>
        HttpResponse.json(TC_TWO_PLACEHOLDERS),
      ),
      http.get('http://test.local/api/test-cases/tc1/runs/latest', () =>
        HttpResponse.json(RUN_COMPLETED),
      ),
      http.get('http://test.local/api/runs/run1/events', () => new Response('', { status: 200 })),
    );
  }

  it("does not disable other placeholders' Run buttons while one is pending", async () => {
    stubTwoPlaceholders();
    // Hang the POST forever so the mutation stays in isPending.
    server.use(
      http.post(
        'http://test.local/api/runs/run1/cells',
        () => new Promise<Response>(() => {}),
      ),
    );

    renderWithProviders(<RunResultsView runId="run1" testCaseId="tc1" />);
    const openaiBtn = await screen.findByRole('button', {
      name: /Run OpenAI\/gpt-4o/i,
    });
    const ollamaBtn = await screen.findByRole('button', {
      name: /Run OLLAMA\/qwen3\.6:latest/i,
    });

    await userEvent.click(openaiBtn);

    // The clicked row's button flips disabled; the OTHER row's button stays enabled.
    await waitFor(() => expect(openaiBtn).toBeDisabled());
    expect(ollamaBtn).not.toBeDisabled();
  });

  it('renders the 400 → model_not_in_config message on the failing row only', async () => {
    stubTwoPlaceholders();
    server.use(
      http.post('http://test.local/api/runs/run1/cells', () =>
        HttpResponse.json({ message: 'not in config' }, { status: 400 }),
      ),
    );

    renderWithProviders(<RunResultsView runId="run1" testCaseId="tc1" />);
    const openaiBtn = await screen.findByRole('button', {
      name: /Run OpenAI\/gpt-4o/i,
    });
    await userEvent.click(openaiBtn);

    await screen.findByText(/Save the model first/i);
    // Only one error rendered (the one row that posted).
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(screen.queryByText(/already has a cell/i)).not.toBeInTheDocument();
  });

  it('renders the 409 → duplicate cell message', async () => {
    stubTwoPlaceholders();
    server.use(
      http.post('http://test.local/api/runs/run1/cells', () =>
        HttpResponse.json({ message: 'duplicate' }, { status: 409 }),
      ),
    );

    renderWithProviders(<RunResultsView runId="run1" testCaseId="tc1" />);
    const openaiBtn = await screen.findByRole('button', {
      name: /Run OpenAI\/gpt-4o/i,
    });
    await userEvent.click(openaiBtn);

    await screen.findByText(/already has a cell/i);
  });

  it('falls back to a generic message on 5xx', async () => {
    stubTwoPlaceholders();
    server.use(
      http.post('http://test.local/api/runs/run1/cells', () =>
        HttpResponse.json({ message: 'boom' }, { status: 500 }),
      ),
    );

    renderWithProviders(<RunResultsView runId="run1" testCaseId="tc1" />);
    const openaiBtn = await screen.findByRole('button', {
      name: /Run OpenAI\/gpt-4o/i,
    });
    await userEvent.click(openaiBtn);

    await screen.findByText(/Could not start the run/i);
  });
});

describe('Global Re-run-all label flip', () => {
  it('reads "Run all" when run has no completed cells and all cells are PENDING', async () => {
    const FRESH = {
      ...RUN_COMPLETED,
      status: 'PENDING',
      completedCells: 0, passedCells: 0, failedCells: 0, erroredCells: 0,
    };
    const PENDING_CELL = { ...CELL_ANTHROPIC, status: 'PENDING' };
    server.use(
      http.get('http://test.local/api/runs/run1', () => HttpResponse.json(FRESH)),
      http.get('http://test.local/api/runs/run1/cells', () => HttpResponse.json({ items: [PENDING_CELL] })),
      http.get('http://test.local/api/test-cases/tc1', () => HttpResponse.json(TC_TWO_MODELS)),
      http.get('http://test.local/api/test-cases/tc1/runs/latest', () => HttpResponse.json(FRESH)),
      http.get('http://test.local/api/runs/run1/events', () => new Response('', { status: 200 })),
    );
    renderWithProviders(<RunResultsView runId="run1" testCaseId="tc1" />);
    expect(await screen.findByRole('button', { name: /Run all/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Re-run all/i })).not.toBeInTheDocument();
  });

  it('reads "Re-run all" when at least one cell has terminal status', async () => {
    stubReads('run1');
    renderWithProviders(<RunResultsView runId="run1" testCaseId="tc1" />);
    expect(await screen.findByRole('button', { name: /Re-run all/i })).toBeInTheDocument();
  });
});
