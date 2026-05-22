import { describe, it, expect } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../setup';
import { makeWrapper } from '../test-utils';
import { useDeleteTestCase } from '../../src/hooks/useDeleteTestCase';
import { useCloneTestCase } from '../../src/hooks/useCloneTestCase';
import { useRun } from '../../src/hooks/useRun';
import { useRunCells } from '../../src/hooks/useRunCells';
import { useRunHistory } from '../../src/hooks/useRunHistory';
import { useLatestRunForTestCase } from '../../src/hooks/useLatestRunForTestCase';
import { useRerunCell } from '../../src/hooks/useRerunCell';
import { useRerunRun } from '../../src/hooks/useRerunRun';
import { useCatalogModels } from '../../src/hooks/useCatalogModels';
import { useSaveAndRun } from '../../src/hooks/useSaveAndRun';

const RUN = {
  id: 'run1',
  testCaseId: 'tc1',
  testCaseSnapshot: {},
  kind: 'MANUAL',
  triggeredByUserId: null,
  status: 'COMPLETED',
  totalCells: 2,
  completedCells: 2,
  passedCells: 1,
  failedCells: 1,
  erroredCells: 0,
  totalCostUsd: 0.01,
  startedAt: '2026-05-22T00:00:00Z',
  completedAt: '2026-05-22T00:01:00Z',
  createdAt: '2026-05-22T00:00:00Z',
};

const CELL = {
  id: 'cell1',
  runId: 'run1',
  provider: 'ANTHROPIC',
  modelId: 'claude-3-5-sonnet',
  status: 'PASSED',
  capturedOutput: 'result',
  capturedJson: { foo: 'bar' },
  judgeVerdict: null,
  diffSummary: null,
  tokensIn: 100,
  tokensOut: 50,
  latencyMs: 1200,
  costUsd: 0.005,
  errorCode: null,
  errorMessage: null,
  attempt: 0,
  createdAt: '2026-05-22T00:00:00Z',
  completedAt: '2026-05-22T00:01:00Z',
};

const TEST_CASE = {
  id: 'tc1',
  name: 'Test',
  description: null,
  systemPrompt: 's',
  userPrompt: 'u',
  inputData: 'd',
  evalType: 'JSON_EXACT',
  expectedJson: {},
  evalPrompt: null,
  models: [],
  fieldOverrides: null,
  tags: [],
  enabled: true,
  createdBy: null,
  updatedBy: null,
  createdAt: '2026-05-22T00:00:00Z',
  updatedAt: '2026-05-22T00:00:00Z',
};

describe('useDeleteTestCase', () => {
  it('sends DELETE and invalidates list', async () => {
    let called = false;
    server.use(
      http.delete('http://test.local/api/test-cases/tc1', () => {
        called = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );

    const { result } = renderHook(() => useDeleteTestCase(), { wrapper: makeWrapper() });
    result.current.mutate('tc1');
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(called).toBe(true);
  });
});

describe('useCloneTestCase', () => {
  it('POSTs to clone endpoint', async () => {
    server.use(
      http.post('http://test.local/api/test-cases/tc1/clone', () =>
        HttpResponse.json({ ...TEST_CASE, id: 'tc2', name: 'Copy of Test' }),
      ),
    );

    const { result } = renderHook(() => useCloneTestCase(), { wrapper: makeWrapper() });
    result.current.mutate({ id: 'tc1', name: 'Copy of Test' });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.id).toBe('tc2');
  });
});

describe('useSaveAndRun', () => {
  it('calls PATCH then POST /run and returns runId', async () => {
    let patchCalled = false;
    let runCalled = false;

    server.use(
      http.patch('http://test.local/api/test-cases/tc1', () => {
        patchCalled = true;
        return HttpResponse.json(TEST_CASE);
      }),
      http.post('http://test.local/api/test-cases/tc1/run', () => {
        runCalled = true;
        return HttpResponse.json({ runId: 'run1' }, { status: 202 });
      }),
    );

    const { result } = renderHook(() => useSaveAndRun(), { wrapper: makeWrapper() });
    result.current.mutate({ id: 'tc1', dto: { name: 'Updated' } });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(patchCalled).toBe(true);
    expect(runCalled).toBe(true);
    expect(result.current.data?.runId).toBe('run1');
  });
});

describe('useRun', () => {
  it('fetches run by id', async () => {
    server.use(
      http.get('http://test.local/api/runs/run1', () => HttpResponse.json(RUN)),
    );

    const { result } = renderHook(() => useRun('run1'), { wrapper: makeWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.id).toBe('run1');
    expect(result.current.data?.status).toBe('COMPLETED');
  });
});

describe('useRunCells', () => {
  it('fetches cells for a run', async () => {
    server.use(
      http.get('http://test.local/api/runs/run1/cells', () =>
        HttpResponse.json({ items: [CELL], nextCursor: null }),
      ),
    );

    const { result } = renderHook(() => useRunCells('run1'), { wrapper: makeWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.items).toHaveLength(1);
    expect(result.current.data?.items[0].id).toBe('cell1');
  });

  it('passes filter params', async () => {
    let seenUrl = '';
    server.use(
      http.get('http://test.local/api/runs/run1/cells', ({ request }) => {
        seenUrl = request.url;
        return HttpResponse.json({ items: [], nextCursor: null });
      }),
    );

    const { result } = renderHook(() => useRunCells('run1', { status: 'PASSED' }), { wrapper: makeWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(seenUrl).toContain('status=PASSED');
  });
});

describe('useRunHistory', () => {
  it('fetches run history for a test case', async () => {
    server.use(
      http.get('http://test.local/api/test-cases/tc1/runs', () =>
        HttpResponse.json({ items: [RUN], nextCursor: null }),
      ),
    );

    const { result } = renderHook(() => useRunHistory('tc1'), { wrapper: makeWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    // Infinite query shape: data.pages is an array of pages, each with items
    const allItems = result.current.data?.pages.flatMap((p) => p.items) ?? [];
    expect(allItems).toHaveLength(1);
  });
});

describe('useLatestRunForTestCase', () => {
  it('returns latest run', async () => {
    server.use(
      http.get('http://test.local/api/test-cases/tc1/runs/latest', () =>
        HttpResponse.json(RUN),
      ),
    );

    const { result } = renderHook(() => useLatestRunForTestCase('tc1'), { wrapper: makeWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.id).toBe('run1');
  });

  it('returns null on 404', async () => {
    server.use(
      http.get('http://test.local/api/test-cases/tc1/runs/latest', () =>
        new HttpResponse(null, { status: 404 }),
      ),
    );

    const { result } = renderHook(() => useLatestRunForTestCase('tc1'), { wrapper: makeWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeNull();
  });
});

describe('useRerunCell', () => {
  it('POSTs to rerun endpoint', async () => {
    server.use(
      http.post('http://test.local/api/runs/run1/cells/cell1/rerun', () =>
        HttpResponse.json({ ...CELL, status: 'PENDING', attempt: 1 }),
      ),
    );

    const { result } = renderHook(() => useRerunCell(), { wrapper: makeWrapper() });
    result.current.mutate({ runId: 'run1', cellId: 'cell1' });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.status).toBe('PENDING');
  });
});

describe('useRerunRun', () => {
  it('POSTs to run endpoint and returns new runId', async () => {
    server.use(
      http.post('http://test.local/api/test-cases/tc1/run', () =>
        HttpResponse.json({ runId: 'run2' }, { status: 202 }),
      ),
    );

    const { result } = renderHook(() => useRerunRun(), { wrapper: makeWrapper() });
    result.current.mutate({ testCaseId: 'tc1' });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.runId).toBe('run2');
  });
});

describe('useCatalogModels', () => {
  it('fetches catalog with providers', async () => {
    server.use(
      http.get('http://test.local/api/catalog/models', () =>
        HttpResponse.json({
          providers: [
            { provider: 'ANTHROPIC', configured: true, models: [{ modelId: 'claude-3-5-sonnet', label: 'Claude 3.5 Sonnet' }] },
          ],
        }),
      ),
    );

    const { result } = renderHook(() => useCatalogModels(), { wrapper: makeWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.providers).toHaveLength(1);
    expect(result.current.data?.providers[0].provider).toBe('ANTHROPIC');
  });
});
