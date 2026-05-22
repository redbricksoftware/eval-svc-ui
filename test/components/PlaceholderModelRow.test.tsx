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

  it('hides the Run button on a historical run', async () => {
    stubReads('run-newer');
    renderWithProviders(<RunResultsView runId="run1" testCaseId="tc1" />);
    await screen.findByText('qwen3.6:latest');
    expect(
      screen.queryByRole('button', { name: /Run OLLAMA\/qwen3\.6:latest/i }),
    ).not.toBeInTheDocument();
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
