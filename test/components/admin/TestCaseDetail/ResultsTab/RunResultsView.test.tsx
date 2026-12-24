import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, act, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../../../setup';
import { makeWrapper, makeQueryClient } from '../../../../test-utils';
import { RunResultsView } from '../../../../../src/components/admin/TestCaseDetail/ResultsTab/RunResultsView';
import { EvalRunStatusENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-run-status.enum';
import { EvalRunCellStatusENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-run-cell-status.enum';
import { EvalProviderENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-provider.enum';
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

  it('Re-run all starts one run for two clicks, and is off until it has started (eval-svc-ui-928-03)', async () => {
    let runs = 0;
    let answer = () => {};
    server.use(
      http.get(`${baseUrl}/runs/${RUN_ID}`, () => HttpResponse.json(mockRun)),
      http.get(`${baseUrl}/runs/${RUN_ID}/cells`, () => HttpResponse.json({ items: mockCells, nextCursor: null })),
      http.get(`${baseUrl}/runs/${RUN_ID}/events`, () => new Response('', { status: 200 })),
      http.post(`${baseUrl}/test-cases/${TEST_CASE_ID}/run`, async () => {
        runs += 1;
        await new Promise<void>((resolve) => { answer = resolve; });
        return HttpResponse.json({ runId: 'r2' });
      }),
    );
    const onRerunAll = vi.fn();
    render(<RunResultsView runId={RUN_ID} testCaseId={TEST_CASE_ID} onRerunAll={onRerunAll} />, { wrapper: makeWrapper() });
    const button = await screen.findByRole('button', { name: /re-run all/i });
    act(() => { button.click(); button.click(); });
    await waitFor(() => expect(runs).toBe(1));
    expect(button).toBeDisabled();
    answer();
    await waitFor(() => expect(onRerunAll).toHaveBeenCalledTimes(1));
    expect(runs).toBe(1);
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

  it('Re-run all 400: shows the server/generic message, NOT "model not in config" (L7)', async () => {
    const user = userEvent.setup();
    server.use(
      http.get(`${baseUrl}/runs/${RUN_ID}`, () => HttpResponse.json(mockRun)),
      http.get(`${baseUrl}/runs/${RUN_ID}/cells`, () => HttpResponse.json({ items: mockCells, nextCursor: null })),
      http.get(`${baseUrl}/runs/${RUN_ID}/events`, () => new Response('', { status: 200 })),
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}/runs/latest`, () => HttpResponse.json(mockRun)),
      // A 400 on the whole-run start path does NOT mean "model not in config" —
      // that mapping is add-cell-specific. The server message must surface instead.
      http.post(`${baseUrl}/test-cases/${TEST_CASE_ID}/run`, () =>
        HttpResponse.json({ message: 'Test case has no models configured.' }, { status: 400 }),
      ),
    );
    render(
      <RunResultsView runId={RUN_ID} testCaseId={TEST_CASE_ID} onRerunAll={vi.fn()} />,
      { wrapper: makeWrapper() },
    );

    const button = await screen.findByRole('button', { name: /Re-run all/i });
    await user.click(button);

    const alert = await screen.findByRole('alert');
    // The add-cell-specific copy must NOT leak onto the rerun-all path.
    expect(alert.textContent).not.toMatch(/Save the model first/i);
    // The server-supplied message is surfaced instead.
    expect(alert.textContent).toMatch(/no models configured/i);
  });

  it('threads the configured judge model into each verdict caption (L8)', async () => {
    const user = userEvent.setup();
    const judgeCell = {
      ...mockCells[0],
      status: EvalRunCellStatusENUM.PASSED,
      judgeVerdict: { equivalent: true, reasoning: 'Close enough to the reference.' },
    };
    server.use(
      // Text-eval snapshot so JudgeVerdictView always renders for the cell.
      http.get(`${baseUrl}/runs/${RUN_ID}`, () =>
        HttpResponse.json({ ...mockRun, testCaseSnapshot: { evalType: 'TEXT_CLOSE', expectedJson: null } }),
      ),
      http.get(`${baseUrl}/runs/${RUN_ID}/cells`, () =>
        HttpResponse.json({ items: [judgeCell], nextCursor: null }),
      ),
      http.get(`${baseUrl}/runs/${RUN_ID}/events`, () => new Response('', { status: 200 })),
      // Settings provide a specific judge model that must appear in the caption.
      http.get(`${baseUrl}/settings`, () =>
        HttpResponse.json({
          judgeModelProvider: 'OPENAI',
          judgeModelId: 'gpt-4o-judge',
          ollamaBaseUrl: null,
          hasAnthropicKey: false,
          hasOpenaiKey: true,
          hasGeminiKey: false,
          updatedAt: '2026-05-22T00:00:00Z',
        }),
      ),
    );
    render(
      <RunResultsView runId={RUN_ID} testCaseId={TEST_CASE_ID} />,
      { wrapper: makeWrapper() },
    );

    await waitFor(() => {
      expect(screen.getByText('claude-3-5-sonnet')).toBeTruthy();
    });
    // Expand the cell to reveal the JudgeVerdictView caption.
    const expandBtn = document.querySelector('[aria-expanded]') as HTMLElement;
    await user.click(expandBtn);
    await waitFor(() => {
      // Caption renders "Judge: gpt-4o-judge" in a single node — match the model
      // substring rather than a standalone text node.
      expect(screen.getByText(/gpt-4o-judge/)).toBeTruthy();
    });
    // The "default" judge fallback must NOT be shown when a model is configured.
    expect(screen.queryByText(/Judge:\s*default\b/)).toBeNull();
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

// The test case whose models back the placeholder rows. Both models already
// have a cell in mockCells, so a HEALTHY cells fetch produces zero placeholders
// — which is what makes the cells-error assertions below meaningful.
const mockTestCase = {
  id: TEST_CASE_ID,
  name: 'tc',
  description: null,
  systemPrompt: 's',
  userPrompt: 'u',
  inputData: '',
  evalType: 'JSON_EXACT',
  expectedJson: { customer: 'Acme' },
  evalPrompt: null,
  models: [
    { provider: EvalProviderENUM.ANTHROPIC, modelId: 'claude-3-5-sonnet' },
    { provider: EvalProviderENUM.OPENAI, modelId: 'gpt-4o' },
  ],
  fieldOverrides: null,
  tags: [],
  enabled: true,
  createdBy: null,
  updatedBy: null,
  createdAt: '2026-05-22T10:00:00Z',
  updatedAt: '2026-05-22T10:00:00Z',
};

describe('RunResultsView query error states', () => {
  it('renders an error card with retry when the run fetch fails (not "Loading results…" forever)', async () => {
    server.use(
      http.get(`${baseUrl}/runs/${RUN_ID}`, () =>
        HttpResponse.json({ message: 'nope' }, { status: 403 }),
      ),
      http.get(`${baseUrl}/runs/${RUN_ID}/cells`, () => HttpResponse.json({ items: [], nextCursor: null })),
      http.get(`${baseUrl}/runs/${RUN_ID}/events`, () => new Response('', { status: 200 })),
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}`, () => HttpResponse.json(mockTestCase)),
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}/runs/latest`, () => HttpResponse.json(mockRun)),
    );
    render(
      <RunResultsView runId={RUN_ID} testCaseId={TEST_CASE_ID} />,
      { wrapper: makeWrapper() },
    );

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/Failed to load this run/i);
    // Negative control: the indefinite "Loading results…" placeholder — the bug
    // this fixes — must be gone once the query has actually failed.
    expect(screen.queryByText(/Loading results/i)).toBeNull();
    expect(screen.getByRole('button', { name: /Retry/i })).toBeTruthy();
  });

  it('run-fetch retry button refetches and recovers', async () => {
    const user = userEvent.setup();
    let attempts = 0;
    server.use(
      http.get(`${baseUrl}/runs/${RUN_ID}`, () => {
        attempts += 1;
        return attempts === 1
          ? HttpResponse.json({ message: 'boom' }, { status: 500 })
          : HttpResponse.json(mockRun);
      }),
      http.get(`${baseUrl}/runs/${RUN_ID}/cells`, () => HttpResponse.json({ items: mockCells, nextCursor: null })),
      http.get(`${baseUrl}/runs/${RUN_ID}/events`, () => new Response('', { status: 200 })),
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}`, () => HttpResponse.json(mockTestCase)),
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}/runs/latest`, () => HttpResponse.json(mockRun)),
    );
    render(
      <RunResultsView runId={RUN_ID} testCaseId={TEST_CASE_ID} />,
      { wrapper: makeWrapper() },
    );

    await user.click(await screen.findByRole('button', { name: /Retry/i }));

    await waitFor(() => {
      expect(screen.getByText('Completed')).toBeTruthy();
    });
  });

  it('renders an error card for a failed cells fetch and does NOT label tested models "Not yet tested"', async () => {
    server.use(
      http.get(`${baseUrl}/runs/${RUN_ID}`, () => HttpResponse.json(mockRun)),
      http.get(`${baseUrl}/runs/${RUN_ID}/cells`, () =>
        HttpResponse.json({ message: 'boom' }, { status: 500 }),
      ),
      http.get(`${baseUrl}/runs/${RUN_ID}/events`, () => new Response('', { status: 200 })),
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}`, () => HttpResponse.json(mockTestCase)),
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}/runs/latest`, () => HttpResponse.json(mockRun)),
    );
    render(
      <RunResultsView runId={RUN_ID} testCaseId={TEST_CASE_ID} />,
      { wrapper: makeWrapper() },
    );

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/Failed to load the results/i);
    // The run header still renders — only the row list failed.
    expect(screen.getByText('Completed')).toBeTruthy();
    // The bug: a failed cells fetch collapsed `cells` to [] and every configured
    // model rendered as a placeholder, claiming an already-tested model was
    // never tested. No placeholder may be built from a FAILED fetch.
    expect(screen.queryByText(/Not yet tested/i)).toBeNull();
    expect(screen.queryByText(/Waiting for cells/i)).toBeNull();
  });

  it('cells-fetch retry button refetches and recovers', async () => {
    const user = userEvent.setup();
    let attempts = 0;
    server.use(
      http.get(`${baseUrl}/runs/${RUN_ID}`, () => HttpResponse.json(mockRun)),
      http.get(`${baseUrl}/runs/${RUN_ID}/cells`, () => {
        attempts += 1;
        return attempts === 1
          ? HttpResponse.json({ message: 'boom' }, { status: 500 })
          : HttpResponse.json({ items: mockCells, nextCursor: null });
      }),
      http.get(`${baseUrl}/runs/${RUN_ID}/events`, () => new Response('', { status: 200 })),
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}`, () => HttpResponse.json(mockTestCase)),
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}/runs/latest`, () => HttpResponse.json(mockRun)),
    );
    render(
      <RunResultsView runId={RUN_ID} testCaseId={TEST_CASE_ID} />,
      { wrapper: makeWrapper() },
    );

    await user.click(await screen.findByRole('button', { name: /Retry/i }));

    await waitFor(() => {
      expect(screen.getByText('claude-3-5-sonnet')).toBeTruthy();
    });
  });

  it('negative control: a healthy fetch renders neither error card nor retry', async () => {
    server.use(
      http.get(`${baseUrl}/runs/${RUN_ID}`, () => HttpResponse.json(mockRun)),
      http.get(`${baseUrl}/runs/${RUN_ID}/cells`, () => HttpResponse.json({ items: mockCells, nextCursor: null })),
      http.get(`${baseUrl}/runs/${RUN_ID}/events`, () => new Response('', { status: 200 })),
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}`, () => HttpResponse.json(mockTestCase)),
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}/runs/latest`, () => HttpResponse.json(mockRun)),
    );
    render(
      <RunResultsView runId={RUN_ID} testCaseId={TEST_CASE_ID} />,
      { wrapper: makeWrapper() },
    );

    await screen.findByText('claude-3-5-sonnet');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('button', { name: /Retry/i })).toBeNull();
  });
});

describe('RunResultsView run-status pill', () => {
  function stubRunWithStatus(status: string) {
    server.use(
      http.get(`${baseUrl}/runs/${RUN_ID}`, () => HttpResponse.json({ ...mockRun, status })),
      http.get(`${baseUrl}/runs/${RUN_ID}/cells`, () => HttpResponse.json({ items: mockCells, nextCursor: null })),
      http.get(`${baseUrl}/runs/${RUN_ID}/events`, () => new Response('', { status: 200 })),
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}`, () => HttpResponse.json(mockTestCase)),
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}/runs/latest`, () => HttpResponse.json(mockRun)),
    );
  }

  it('renders ABORTED with a localized label and its own (non-fallback) color', async () => {
    stubRunWithStatus(EvalRunStatusENUM.ABORTED);
    render(
      <RunResultsView runId={RUN_ID} testCaseId={TEST_CASE_ID} />,
      { wrapper: makeWrapper() },
    );

    const pill = await screen.findByText('Aborted');
    // The raw enum key must not leak — ABORTED is a known terminal state.
    expect(screen.queryByText('ABORTED')).toBeNull();
    // …and it must not land in the unknown-status gray fallback.
    expect(pill.className).not.toMatch(/bg-gray-100/);
    expect(pill.className).toMatch(/orange/);
  });

  it('negative control: a genuinely unknown status still uses the gray drift fallback', async () => {
    stubRunWithStatus('SOMETHING_NEW');
    render(
      <RunResultsView runId={RUN_ID} testCaseId={TEST_CASE_ID} />,
      { wrapper: makeWrapper() },
    );

    const pill = await screen.findByText('SOMETHING_NEW');
    expect(pill.className).toMatch(/bg-gray-100/);
  });
});

describe('RunResultsView per-cell rerun', () => {
  const RERUN_CELL_1 = `${baseUrl}/runs/${RUN_ID}/cells/cell-1/rerun`;

  function stubHealthyReads() {
    server.use(
      http.get(`${baseUrl}/runs/${RUN_ID}`, () => HttpResponse.json(mockRun)),
      http.get(`${baseUrl}/runs/${RUN_ID}/cells`, () => HttpResponse.json({ items: mockCells, nextCursor: null })),
      http.get(`${baseUrl}/runs/${RUN_ID}/events`, () => new Response('', { status: 200 })),
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}`, () => HttpResponse.json(mockTestCase)),
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}/runs/latest`, () => HttpResponse.json(mockRun)),
    );
  }

  it('POSTs the rerun for the clicked cell', async () => {
    const user = userEvent.setup();
    stubHealthyReads();
    let hit = 0;
    server.use(
      http.post(RERUN_CELL_1, () => {
        hit += 1;
        return HttpResponse.json({ ...mockCells[0], status: EvalRunCellStatusENUM.PENDING });
      }),
    );
    render(
      <RunResultsView runId={RUN_ID} testCaseId={TEST_CASE_ID} />,
      { wrapper: makeWrapper() },
    );

    await user.click(await screen.findByRole('button', { name: /Re-run Anthropic\/claude-3-5-sonnet/i }));
    await waitFor(() => expect(hit).toBe(1));
    // Success path surfaces no error.
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('surfaces a 409 as "still running" copy, not silence', async () => {
    const user = userEvent.setup();
    stubHealthyReads();
    server.use(
      http.post(RERUN_CELL_1, () =>
        HttpResponse.json({ message: 'cell cell-1 is not in a terminal status' }, { status: 409 }),
      ),
    );
    render(
      <RunResultsView runId={RUN_ID} testCaseId={TEST_CASE_ID} />,
      { wrapper: makeWrapper() },
    );

    await user.click(await screen.findByRole('button', { name: /Re-run Anthropic\/claude-3-5-sonnet/i }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/still running/i);
    // The add-cell-specific 409 copy must NOT leak onto the rerun-cell path.
    expect(alert.textContent).not.toMatch(/already has a cell/i);
  });

  it('surfaces a 5xx as the generic message', async () => {
    const user = userEvent.setup();
    stubHealthyReads();
    server.use(
      http.post(RERUN_CELL_1, () => HttpResponse.json({ message: 'boom' }, { status: 503 })),
    );
    render(
      <RunResultsView runId={RUN_ID} testCaseId={TEST_CASE_ID} />,
      { wrapper: makeWrapper() },
    );

    await user.click(await screen.findByRole('button', { name: /Re-run Anthropic\/claude-3-5-sonnet/i }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/Could not start the run/i);
  });

  it('keeps pending + error state on the clicked row only (per-row mutation)', async () => {
    const user = userEvent.setup();
    stubHealthyReads();
    server.use(
      // Hang forever so the clicked row's mutation stays isPending.
      http.post(RERUN_CELL_1, () => new Promise<Response>(() => {})),
    );
    render(
      <RunResultsView runId={RUN_ID} testCaseId={TEST_CASE_ID} />,
      { wrapper: makeWrapper() },
    );

    const first = await screen.findByRole('button', { name: /Re-run Anthropic\/claude-3-5-sonnet/i });
    const second = await screen.findByRole('button', { name: /Re-run OpenAI\/gpt-4o/i });
    await user.click(first);

    await waitFor(() => expect((first as HTMLButtonElement).disabled).toBe(true));
    // A shared mutation would disable this one too — the cross-contamination
    // the PlaceholderModelRow comment already warns about.
    expect((second as HTMLButtonElement).disabled).toBe(false);
  });
});

describe('RunResultsView row list semantics', () => {
  it('exposes the merged rows as a named list of listitems', async () => {
    server.use(
      http.get(`${baseUrl}/runs/${RUN_ID}`, () => HttpResponse.json(mockRun)),
      http.get(`${baseUrl}/runs/${RUN_ID}/cells`, () => HttpResponse.json({ items: mockCells, nextCursor: null })),
      http.get(`${baseUrl}/runs/${RUN_ID}/events`, () => new Response('', { status: 200 })),
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}`, () => HttpResponse.json(mockTestCase)),
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}/runs/latest`, () => HttpResponse.json(mockRun)),
    );
    render(
      <RunResultsView runId={RUN_ID} testCaseId={TEST_CASE_ID} />,
      { wrapper: makeWrapper() },
    );

    const list = await screen.findByRole('list', { name: /Model results/i });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
  });

  it('keeps the results on the page when a later refresh fails, and says so (eval-svc-ui-003-05)', async () => {
    const user = userEvent.setup();
    const qc = makeQueryClient();
    let isDown = false;
    const orDown = (body: object) => (isDown ? HttpResponse.json({ message: 'boom' }, { status: 500 }) : HttpResponse.json(body));
    server.use(
      http.get(`${baseUrl}/runs/${RUN_ID}`, () => orDown(mockRun)),
      http.get(`${baseUrl}/runs/${RUN_ID}/cells`, () => orDown({ items: mockCells, nextCursor: null })),
      http.get(`${baseUrl}/runs/${RUN_ID}/events`, () => new Response('', { status: 200 })),
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}`, () => HttpResponse.json(mockTestCase)),
      http.get(`${baseUrl}/test-cases/${TEST_CASE_ID}/runs/latest`, () => HttpResponse.json(mockRun)),
    );
    render(<RunResultsView runId={RUN_ID} testCaseId={TEST_CASE_ID} />, { wrapper: makeWrapper({ queryClient: qc }) });
    await screen.findByText('gpt-4o');

    isDown = true;
    await act(() => qc.invalidateQueries({ queryKey: ['evalSvc', 'runs', RUN_ID] }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not refresh/i);
    expect(screen.getByText('gpt-4o')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();

    isDown = false;
    await user.click(screen.getByRole('button', { name: /Retry/i }));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });
});
