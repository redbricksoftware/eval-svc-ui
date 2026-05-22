import { describe, it, expect, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { QueryClient } from '@tanstack/react-query';
import { server } from '../setup';
import { makeWrapper } from '../test-utils';
import { useAddCellAndRun } from '../../src/hooks/useAddCellAndRun';

const CELL = {
  id: 'cell-new',
  runId: 'run1',
  provider: 'OLLAMA',
  modelId: 'qwen3.6:latest',
  status: 'PENDING',
  capturedOutput: null,
  capturedJson: null,
  judgeVerdict: null,
  diffSummary: null,
  tokensIn: 0,
  tokensOut: 0,
  latencyMs: 0,
  costUsd: null,
  errorCode: null,
  errorMessage: null,
  attempt: 0,
  createdAt: '2026-05-22T00:00:00Z',
  completedAt: null,
};

describe('useAddCellAndRun', () => {
  it('POSTs to /runs/:runId/cells with the right body and returns the new cell', async () => {
    let captured: { url: string; body: unknown } | null = null;
    server.use(
      http.post('http://test.local/api/runs/run1/cells', async ({ request }) => {
        captured = { url: request.url, body: await request.json() };
        return HttpResponse.json(CELL, { status: 201 });
      }),
    );

    const { result } = renderHook(() => useAddCellAndRun(), {
      wrapper: makeWrapper(),
    });
    result.current.mutate({
      runId: 'run1',
      provider: 'OLLAMA' as never,
      modelId: 'qwen3.6:latest',
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(captured).not.toBeNull();
    expect(captured!.body).toEqual({
      provider: 'OLLAMA',
      modelId: 'qwen3.6:latest',
    });
    expect(result.current.data?.id).toBe('cell-new');
  });

  it('invalidates run.cells and run.one on success', async () => {
    server.use(
      http.post('http://test.local/api/runs/run1/cells', () =>
        HttpResponse.json(CELL, { status: 201 }),
      ),
    );

    const qc = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    const spy = vi.spyOn(qc, 'invalidateQueries');

    const wrapper = makeWrapper({ queryClient: qc });
    const { result } = renderHook(() => useAddCellAndRun(), { wrapper });
    result.current.mutate({
      runId: 'run1',
      provider: 'OLLAMA' as never,
      modelId: 'qwen3.6:latest',
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const invalidatedKeys = spy.mock.calls.map((call) => call[0]);
    expect(invalidatedKeys).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          queryKey: ['evalSvc', 'runs', 'run1', 'cells'],
        }),
        expect.objectContaining({
          queryKey: ['evalSvc', 'runs', 'run1'],
        }),
      ]),
    );
  });
});
