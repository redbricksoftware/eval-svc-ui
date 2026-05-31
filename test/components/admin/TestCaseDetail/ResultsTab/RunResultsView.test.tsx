import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../../../setup';
import { makeWrapper, makeQueryClient } from '../../../../test-utils';
import { RunResultsView } from '../../../../../src/components/admin/TestCaseDetail/ResultsTab/RunResultsView';
import { EvalRunStatusENUM } from '@kineticflux/shared-dto/enums/eval-run-status.enum';
import { EvalRunCellStatusENUM } from '@kineticflux/shared-dto/enums/eval-run-cell-status.enum';
import { EvalProviderENUM } from '@kineticflux/shared-dto/enums/eval-provider.enum';
import { baseUrl } from '../../../../msw-handlers';

const RUN_ID = 'run-abc';
const TEST_CASE_ID = 'tc-123';

const mockRun = {
  id: RUN_ID,
  testCaseId: TEST_CASE_ID,
  testCaseSnapshot: { expectedJson: { customer: 'Acme' } },
  kind: 'MANUAL',
  triggeredByUserId: 'user-1',
  status: EvalRunStatusENUM.COMPLETED,
  totalCells: 2,
  completedCells: 2,
  passedCells: 1,
  failedCells: 1,
  erroredCells: 0,
  totalCostUsd: 0.0048,
  startedAt: '2026-05-22T10:00:00Z',
  completedAt: '2026-05-22T10:01:00Z',
  createdAt: '2026-05-22T10:00:00Z',
};

const mockCells = [
  {
    id: 'cell-1',
    runId: RUN_ID,
    provider: EvalProviderENUM.ANTHROPIC,
    modelId: 'claude-3-5-sonnet',
    status: EvalRunCellStatusENUM.PASSED,
    capturedOutput: '{"customer":"Acme"}',
    capturedJson: { customer: 'Acme' },
    judgeVerdict: null,
    diffSummary: null,
    tokensIn: 100,
    tokensOut: 50,
    latencyMs: 1100,
    costUsd: 0.0024,
    errorCode: null,
    errorMessage: null,
    attempt: 0,
    createdAt: '2026-05-22T10:00:00Z',
    completedAt: '2026-05-22T10:00:01Z',
  },
  {
    id: 'cell-2',
    runId: RUN_ID,
    provider: EvalProviderENUM.OPENAI,
    modelId: 'gpt-4o',
    status: EvalRunCellStatusENUM.FAILED,
    capturedOutput: '{"customer":"Acme Corp","extra":1}',
    capturedJson: { customer: 'Acme Corp', extra: 1 },
    judgeVerdict: { equivalent: false, reasoning: 'Extra field present.' },
    diffSummary: { missingKeys: [], extraKeys: ['extra'], diffPaths: [] },
    tokensIn: 120,
    tokensOut: 60,
    latencyMs: 900,
    costUsd: 0.0024,
    errorCode: null,
    errorMessage: null,
    attempt: 0,
    createdAt: '2026-05-22T10:00:00Z',
    completedAt: '2026-05-22T10:00:01Z',
  },
];

describe('RunResultsView', () => {
  it('renders run header with status and counts', async () => {
    server.use(
      http.get(`${baseUrl}/runs/${RUN_ID}`, () => HttpResponse.json(mockRun)),
      http.get(`${baseUrl}/runs/${RUN_ID}/cells`, () => HttpResponse.json({ items: mockCells, nextCursor: null })),
      http.get(`${baseUrl}/runs/${RUN_ID}/events`, () => new Response('', { status: 200 })),
    );
    render(
      <RunResultsView runId={RUN_ID} testCaseId={TEST_CASE_ID} />,
      { wrapper: makeWrapper() },
    );
    await waitFor(() => {
      expect(screen.getByText('Completed')).toBeTruthy();
      // The passedCells count is inside a <strong> tag
      expect(screen.getByText('1')).toBeTruthy();
      // The total cost is rendered in the header
      expect(screen.getByText(/Total cost/i)).toBeTruthy();
    });
  });

  it('renders 2 model result rows', async () => {
    server.use(
      http.get(`${baseUrl}/runs/${RUN_ID}`, () => HttpResponse.json(mockRun)),
      http.get(`${baseUrl}/runs/${RUN_ID}/cells`, () => HttpResponse.json({ items: mockCells, nextCursor: null })),
      http.get(`${baseUrl}/runs/${RUN_ID}/events`, () => new Response('', { status: 200 })),
    );
    render(
      <RunResultsView runId={RUN_ID} testCaseId={TEST_CASE_ID} />,
      { wrapper: makeWrapper() },
    );
    await waitFor(() => {
      expect(screen.getByText('claude-3-5-sonnet')).toBeTruthy();
      expect(screen.getByText('gpt-4o')).toBeTruthy();
    });
  });

  it('shows empty state when no cells', async () => {
    server.use(
      http.get(`${baseUrl}/runs/${RUN_ID}`, () => HttpResponse.json(mockRun)),
      http.get(`${baseUrl}/runs/${RUN_ID}/cells`, () => HttpResponse.json({ items: [], nextCursor: null })),
      http.get(`${baseUrl}/runs/${RUN_ID}/events`, () => new Response('', { status: 200 })),
    );
    render(
      <RunResultsView runId={RUN_ID} testCaseId={TEST_CASE_ID} />,
      { wrapper: makeWrapper() },
    );
    await waitFor(() => {
      expect(screen.getByText(/Waiting for cells/i)).toBeTruthy();
    });
  });

  it('renders Re-run all button', async () => {
    server.use(
      http.get(`${baseUrl}/runs/${RUN_ID}`, () => HttpResponse.json(mockRun)),
      http.get(`${baseUrl}/runs/${RUN_ID}/cells`, () => HttpResponse.json({ items: mockCells, nextCursor: null })),
      http.get(`${baseUrl}/runs/${RUN_ID}/events`, () => new Response('', { status: 200 })),
    );
    render(
      <RunResultsView runId={RUN_ID} testCaseId={TEST_CASE_ID} onRerunAll={vi.fn()} />,
      { wrapper: makeWrapper() },
    );
    await waitFor(() => {
      expect(screen.getByText(/↻ Re-run all/i)).toBeTruthy();
    });
  });

  it('surfaces an inline error when Re-run all fails (no silent swallow)', async () => {
    const user = userEvent.setup();
    server.use(
      http.get(`${baseUrl}/runs/${RUN_ID}`, () => HttpResponse.json(mockRun)),
      http.get(`${baseUrl}/runs/${RUN_ID}/cells`, () => HttpResponse.json({ items: mockCells, nextCursor: null })),
      http.get(`${baseUrl}/runs/${RUN_ID}/events`, () => new Response('', { status: 200 })),
      // latest-run lookup makes this run the latest so the button is enabled
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}/runs/latest`, () => HttpResponse.json(mockRun)),
      // The rerun POST fails with a 503
      http.post(`${baseUrl}/test-cases/${TEST_CASE_ID}/run`, () =>
        HttpResponse.json({ message: 'eval-svc is busy' }, { status: 503 }),
      ),
    );
    render(
      <RunResultsView runId={RUN_ID} testCaseId={TEST_CASE_ID} onRerunAll={vi.fn()} />,
      { wrapper: makeWrapper() },
    );

    const button = await screen.findByRole('button', { name: /Re-run all/i });
    await user.click(button);

    // The operator must get feedback — an inline error, not a silent no-op.
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeTruthy();
    });
    // Button re-enables so the operator can retry.
    await waitFor(() => {
      expect((button as HTMLButtonElement).disabled).toBe(false);
    });
  });

  it('updates row status via SSE cache patch (simulated via queryClient)', async () => {
    const qc = makeQueryClient();

    server.use(
      http.get(`${baseUrl}/runs/${RUN_ID}`, () => HttpResponse.json({ ...mockRun, status: EvalRunStatusENUM.RUNNING, passedCells: 0 })),
      http.get(`${baseUrl}/runs/${RUN_ID}/cells`, () =>
        HttpResponse.json({
          items: [{ ...mockCells[0], status: EvalRunCellStatusENUM.RUNNING }],
          nextCursor: null,
        }),
      ),
      http.get(`${baseUrl}/runs/${RUN_ID}/events`, () => new Response('', { status: 200 })),
    );

    render(
      <RunResultsView runId={RUN_ID} testCaseId={TEST_CASE_ID} />,
      { wrapper: makeWrapper({ queryClient: qc }) },
    );

    await waitFor(() => {
      expect(screen.getByText('claude-3-5-sonnet')).toBeTruthy();
    });

    // Simulate a cache patch (what SSE would do)
    act(() => {
      qc.setQueryData(
        ['evalSvc', 'runs', RUN_ID, 'cells', {}],
        {
          items: [{ ...mockCells[0], status: EvalRunCellStatusENUM.PASSED }],
          nextCursor: null,
        },
      );
    });

    await waitFor(() => {
      expect(screen.getByText('Passed')).toBeTruthy();
    });
  });
});
