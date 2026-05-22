import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient } from '@tanstack/react-query';
import { makeWrapper } from '../test-utils';
import { useRunEventsSse } from '../../src/hooks/useRunEventsSse';
import { cacheKeys } from '../../src/hooks/cacheKeys';

// Mock @microsoft/fetch-event-source so we can control what events get emitted.
const mockFetchEventSource = vi.fn();
vi.mock('@microsoft/fetch-event-source', () => ({
  fetchEventSource: (...args: Parameters<typeof mockFetchEventSource>) =>
    mockFetchEventSource(...args),
}));

const CELL = {
  id: 'cell1',
  runId: 'run1',
  provider: 'ANTHROPIC',
  modelId: 'claude-3-5-sonnet',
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

const RUN = {
  id: 'run1',
  testCaseId: 'tc1',
  testCaseSnapshot: {},
  kind: 'MANUAL',
  triggeredByUserId: null,
  status: 'RUNNING',
  totalCells: 1,
  completedCells: 0,
  passedCells: 0,
  failedCells: 0,
  erroredCells: 0,
  totalCostUsd: 0,
  startedAt: '2026-05-22T00:00:00Z',
  completedAt: null,
  createdAt: '2026-05-22T00:00:00Z',
};

describe('useRunEventsSse', () => {
  let qc: QueryClient;

  beforeEach(() => {
    // Use a non-zero gcTime so setQueryData persists between reads.
    qc = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: 30_000, staleTime: 0 },
        mutations: { retry: false },
      },
    });
    // Pre-seed cache
    qc.setQueryData(cacheKeys.runs.cells('run1'), { items: [{ ...CELL }], nextCursor: null });
    qc.setQueryData(cacheKeys.runs.one('run1'), { ...RUN });
    mockFetchEventSource.mockReset();
    mockFetchEventSource.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  function getOnMessage() {
    // fetchEventSource is called with (url, options) — extract onmessage
    const calls = mockFetchEventSource.mock.calls;
    if (!calls.length) return null;
    return calls[0][1]?.onmessage as ((ev: { data: string }) => void) | undefined;
  }

  it('opens SSE stream for the given runId', async () => {
    renderHook(() => useRunEventsSse('run1'), {
      wrapper: makeWrapper({ queryClient: qc }),
    });

    await waitFor(() => expect(mockFetchEventSource).toHaveBeenCalledTimes(1));
    const [url] = mockFetchEventSource.mock.calls[0];
    expect(url).toContain('/runs/run1/events');
  });

  it('patches cell status on cell.status event', async () => {
    renderHook(() => useRunEventsSse('run1'), {
      wrapper: makeWrapper({ queryClient: qc }),
    });

    await waitFor(() => expect(mockFetchEventSource).toHaveBeenCalledTimes(1));

    // Verify cache was seeded correctly on this qc
    const seeded = qc.getQueryData<{ items: typeof CELL[] }>(cacheKeys.runs.cells('run1'));
    expect(seeded?.items[0].status).toBe('PENDING');

    const onmessage = getOnMessage();
    act(() => {
      onmessage?.({ data: JSON.stringify({ type: 'cell.status', cellId: 'cell1', status: 'RUNNING' }) });
    });

    await waitFor(() => {
      const cache = qc.getQueryData<{ items: typeof CELL[] }>(cacheKeys.runs.cells('run1'));
      expect(cache?.items[0].status).toBe('RUNNING');
    });
  });

  it('patches cell status + run counters on cell.completed event', async () => {
    renderHook(() => useRunEventsSse('run1'), {
      wrapper: makeWrapper({ queryClient: qc }),
    });

    await waitFor(() => expect(mockFetchEventSource).toHaveBeenCalledTimes(1));
    const onmessage = getOnMessage();

    act(() => {
      onmessage?.({
        data: JSON.stringify({
          type: 'cell.completed',
          cellId: 'cell1',
          status: 'PASSED',
          passedDelta: 1,
          failedDelta: 0,
          erroredDelta: 0,
          costDelta: 0.005,
        }),
      });
    });

    const cellCache = qc.getQueryData<{ items: typeof CELL[] }>(cacheKeys.runs.cells('run1'));
    expect(cellCache?.items[0].status).toBe('PASSED');

    const runCache = qc.getQueryData<typeof RUN>(cacheKeys.runs.one('run1'));
    expect(runCache?.passedCells).toBe(1);
    expect(runCache?.completedCells).toBe(1);
    expect(runCache?.totalCostUsd).toBeCloseTo(0.005);
  });

  it('patches run status on run.completed event', async () => {
    renderHook(() => useRunEventsSse('run1'), {
      wrapper: makeWrapper({ queryClient: qc }),
    });

    await waitFor(() => expect(mockFetchEventSource).toHaveBeenCalledTimes(1));
    const onmessage = getOnMessage();

    act(() => {
      onmessage?.({
        data: JSON.stringify({ type: 'run.completed', status: 'COMPLETED' }),
      });
    });

    const runCache = qc.getQueryData<typeof RUN>(cacheKeys.runs.one('run1'));
    expect(runCache?.status).toBe('COMPLETED');
  });

  it('does nothing when runId is null', () => {
    renderHook(() => useRunEventsSse(null), {
      wrapper: makeWrapper({ queryClient: qc }),
    });

    expect(mockFetchEventSource).not.toHaveBeenCalled();
  });

  it('passes Authorization header to fetchEventSource in header (bearer) mode', async () => {
    const token = 'test-token-abc123';
    const headerConfig = {
      baseURL: 'http://test.local/api',
      auth: {
        mode: 'header' as const,
        getHeaders: () => Promise.resolve({ Authorization: `Bearer ${token}` }),
      },
    };

    renderHook(() => useRunEventsSse('run1'), {
      wrapper: makeWrapper({ config: headerConfig, queryClient: qc }),
    });

    await waitFor(() => expect(mockFetchEventSource).toHaveBeenCalledTimes(1));

    const [, options] = mockFetchEventSource.mock.calls[0];
    expect(options.headers).toEqual({ Authorization: `Bearer ${token}` });
    expect(options.credentials).toBe('same-origin');
  });

  it('uses credentials:include and no extra headers in cookie mode', async () => {
    renderHook(() => useRunEventsSse('run1'), {
      wrapper: makeWrapper({ queryClient: qc }), // TEST_CONFIG uses cookie mode
    });

    await waitFor(() => expect(mockFetchEventSource).toHaveBeenCalledTimes(1));

    const [, options] = mockFetchEventSource.mock.calls[0];
    expect(options.credentials).toBe('include');
    expect(options.headers).toEqual({});
  });
});
