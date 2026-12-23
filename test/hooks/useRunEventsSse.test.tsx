import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { makeWrapper } from '../test-utils';
import { EvalSvcProvider } from '../../src/provider/EvalSvcProvider';
import { useRunEventsSse } from '../../src/hooks/useRunEventsSse';
import { useRunCells } from '../../src/hooks/useRunCells';
import { cacheKeys } from '../../src/hooks/cacheKeys';
import { http, HttpResponse } from 'msw';
import type * as FetchEventSource from '@microsoft/fetch-event-source';
import { server } from '../setup';

// Mock @microsoft/fetch-event-source so we can control what events get emitted.
// Preserve EventStreamContentType (the hook imports it for the onopen
// content-type check) by spreading the real module.
const mockFetchEventSource = vi.fn();
vi.mock('@microsoft/fetch-event-source', async (importOriginal) => {
  const actual = await importOriginal<typeof FetchEventSource>();
  return {
    ...actual,
    fetchEventSource: (...args: Parameters<typeof mockFetchEventSource>) =>
      mockFetchEventSource(...args),
  };
});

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

  // EVALUI-TEST-004: a single malformed or empty SSE frame must not throw out of
  // the message pump (which would tear down the stream) or mutate the cache.
  it('ignores a malformed-JSON frame without throwing or mutating the cache', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    renderHook(() => useRunEventsSse('run1'), {
      wrapper: makeWrapper({ queryClient: qc }),
    });
    await waitFor(() => expect(mockFetchEventSource).toHaveBeenCalledTimes(1));

    const onmessage = getOnMessage();
    expect(() =>
      act(() => {
        onmessage?.({ data: 'not json' });
      }),
    ).not.toThrow();

    expect(warn).toHaveBeenCalled();
    const cache = qc.getQueryData<{ items: typeof CELL[] }>(cacheKeys.runs.cells('run1'));
    expect(cache?.items[0].status).toBe('PENDING');
    warn.mockRestore();
  });

  it('ignores an empty-data frame as a silent no-op', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    renderHook(() => useRunEventsSse('run1'), {
      wrapper: makeWrapper({ queryClient: qc }),
    });
    await waitFor(() => expect(mockFetchEventSource).toHaveBeenCalledTimes(1));

    const onmessage = getOnMessage();
    expect(() =>
      act(() => {
        onmessage?.({ data: '' });
      }),
    ).not.toThrow();

    // Empty frame returns before the JSON.parse warn path.
    expect(warn).not.toHaveBeenCalled();
    const cache = qc.getQueryData<{ items: typeof CELL[] }>(cacheKeys.runs.cells('run1'));
    expect(cache?.items[0].status).toBe('PENDING');
    warn.mockRestore();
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

  // EVALUI-PERF-001: a burst of cell.completed events (staggered model
  // completions) must collapse into ONE cells-collection refetch, not one per
  // event — each was issuing a full GET /runs/:id/cells to pick up a single
  // cell's fields.
  it('coalesces a burst of cell.completed invalidations into a single cells-query refetch', async () => {
    vi.useFakeTimers();
    try {
      const invalidateSpy = vi.spyOn(qc, 'invalidateQueries');

      renderHook(() => useRunEventsSse('run1'), {
        wrapper: makeWrapper({ queryClient: qc }),
      });

      await vi.waitFor(() => expect(mockFetchEventSource).toHaveBeenCalledTimes(1));
      const onmessage = getOnMessage();
      invalidateSpy.mockClear();

      // Three cells finishing back-to-back within the debounce window.
      act(() => {
        onmessage?.({ data: JSON.stringify({ type: 'cell.completed', cellId: 'cell1', status: 'PASSED', passedDelta: 1 }) });
        onmessage?.({ data: JSON.stringify({ type: 'cell.completed', cellId: 'cell2', status: 'PASSED', passedDelta: 1 }) });
        onmessage?.({ data: JSON.stringify({ type: 'cell.completed', cellId: 'cell3', status: 'FAILED', failedDelta: 1 }) });
      });

      // Nothing fires until the coalescing window elapses.
      const cellsInvalidateCalls = () =>
        invalidateSpy.mock.calls.filter(
          (c) => c[0]?.queryKey?.toString() === cacheKeys.runs.cells('run1').toString(),
        );
      expect(cellsInvalidateCalls()).toHaveLength(0);

      act(() => {
        vi.advanceTimersByTime(500);
      });

      expect(cellsInvalidateCalls()).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('primes the run-header counters from a run.snapshot event on (re)subscribe', async () => {
    renderHook(() => useRunEventsSse('run1'), {
      wrapper: makeWrapper({ queryClient: qc }),
    });

    await waitFor(() => expect(mockFetchEventSource).toHaveBeenCalledTimes(1));
    const onmessage = getOnMessage();

    // The seeded run row is all-zeros (RUNNING). A snapshot frame (the first frame
    // on subscribe to an in-progress run) must seed the ABSOLUTE counter values so
    // the header isn't stale until the next delta (finding 02-F2).
    act(() => {
      onmessage?.({
        data: JSON.stringify({
          type: 'run.snapshot',
          runId: 'run1',
          status: 'RUNNING',
          totalCells: 6,
          completedCells: 4,
          passedCells: 3,
          failedCells: 1,
          erroredCells: 0,
          totalCostUsd: 0.0123,
        }),
      });
    });

    const runCache = qc.getQueryData<typeof RUN>(cacheKeys.runs.one('run1'));
    expect(runCache?.status).toBe('RUNNING');
    expect(runCache?.totalCells).toBe(6);
    expect(runCache?.completedCells).toBe(4);
    expect(runCache?.passedCells).toBe(3);
    expect(runCache?.failedCells).toBe(1);
    expect(runCache?.erroredCells).toBe(0);
    expect(runCache?.totalCostUsd).toBeCloseTo(0.0123);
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

  // Regression: 2026-05-23 add-cell smoke. After addCellAndRun the server
  // zeros the run counters so finalize() can rebuild from the run_cells
  // aggregate. cell.completed only carries incremental deltas; without an
  // explicit refetch on run.completed the UI counts stay stuck at the
  // delta-since-this-rerun value instead of catching up to the full aggregate
  // the DB now holds. Symptom in the wild: "Completed 0/6 passed 1 failed"
  // after rerunning one cell of a 6-cell run, until a hard reload.
  it('invalidates the run query on run.completed so finalize()-rebuilt counters reach the UI', async () => {
    const invalidateSpy = vi.spyOn(qc, 'invalidateQueries');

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

    const invalidatedKeys = invalidateSpy.mock.calls.map((c) => c[0]?.queryKey);
    expect(invalidatedKeys).toContainEqual(cacheKeys.runs.one('run1'));
    expect(invalidatedKeys).toContainEqual(cacheKeys.runs.cells('run1'));
  });

  // M2: the list-page LastResultBadge derives from the test case's latest run.
  // On a terminal run.completed the hook must also invalidate the parent
  // test-cases list so the badge refreshes — patching only the run's own
  // queries leaves it stale (SSE terminal event → invalidate parent).
  it('invalidates the parent test-cases list on run.completed so the LastResultBadge refreshes', async () => {
    const invalidateSpy = vi.spyOn(qc, 'invalidateQueries');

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

    const invalidatedKeys = invalidateSpy.mock.calls.map((c) => c[0]?.queryKey);
    expect(invalidatedKeys).toContainEqual(cacheKeys.testCases.all);
    // …in ADDITION to the run's own queries.
    expect(invalidatedKeys).toContainEqual(cacheKeys.runs.one('run1'));
    expect(invalidatedKeys).toContainEqual(cacheKeys.runs.cells('run1'));
  });

  // Regression: 2026-05-23 add-cell smoke. After addCellAndRun the cell-worker
  // publishes cell.status to the run's rxjs Subject ~ms after the HTTP
  // response, while the browser is still negotiating fetchEventSource. Publishes
  // with no live subscriber are silently dropped (eval-svc [SSE] logs show
  // `hasSubject=false delivered=false` on every reproducer). For a fast Ollama
  // call cell.completed papers over it; for a 13s LLM call the row would stay
  // on Pending for the entire duration. Refetching cells the moment the SSE
  // connection is live catches up any pre-subscribe status mutations.
  it('invalidates the cells query on SSE onopen so dropped pre-subscribe status events self-heal', async () => {
    const invalidateSpy = vi.spyOn(qc, 'invalidateQueries');

    renderHook(() => useRunEventsSse('run1'), {
      wrapper: makeWrapper({ queryClient: qc }),
    });

    await waitFor(() => expect(mockFetchEventSource).toHaveBeenCalledTimes(1));

    const onopen = mockFetchEventSource.mock.calls[0][1]?.onopen as
      | ((res: { ok: boolean; status: number; headers: { get: (k: string) => string | null } }) => Promise<void> | void)
      | undefined;
    expect(onopen).toBeTypeOf('function');

    await act(async () => {
      await onopen!({
        ok: true,
        status: 200,
        headers: { get: () => 'text/event-stream' },
      });
    });

    const invalidatedKeys = invalidateSpy.mock.calls.map((c) => c[0]?.queryKey);
    expect(invalidatedKeys).toContainEqual(cacheKeys.runs.cells('run1'));
  });

  it('does nothing when runId is null', () => {
    renderHook(() => useRunEventsSse(null), {
      wrapper: makeWrapper({ queryClient: qc }),
    });

    expect(mockFetchEventSource).not.toHaveBeenCalled();
  });

  it('does not open SSE when enabled=false', () => {
    renderHook(() => useRunEventsSse('run1', false), {
      wrapper: makeWrapper({ queryClient: qc }),
    });

    expect(mockFetchEventSource).not.toHaveBeenCalled();
  });

  it('reconnects SSE when enabled flips false → true (per-cell rerun case)', async () => {
    const { rerender } = renderHook(
      ({ enabled }: { enabled: boolean }) => useRunEventsSse('run1', enabled),
      {
        wrapper: makeWrapper({ queryClient: qc }),
        initialProps: { enabled: false },
      },
    );

    expect(mockFetchEventSource).not.toHaveBeenCalled();

    rerender({ enabled: true });

    await waitFor(() => expect(mockFetchEventSource).toHaveBeenCalledTimes(1));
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

  // MEDIUM (onopen): a 200 that is not text/event-stream (proxy error page,
  // HTML login redirect) must be treated as fatal, not retried forever.
  it('throws (fatal) when onopen sees a non event-stream 200 response', async () => {
    renderHook(() => useRunEventsSse('run1'), {
      wrapper: makeWrapper({ queryClient: qc }),
    });
    await waitFor(() => expect(mockFetchEventSource).toHaveBeenCalledTimes(1));

    const onopen = mockFetchEventSource.mock.calls[0][1]?.onopen as
      | ((res: { ok: boolean; status: number; headers: { get: (k: string) => string | null } }) => Promise<void>)
      | undefined;

    await expect(
      onopen!({
        ok: true,
        status: 200,
        headers: { get: () => 'text/html' },
      }),
    ).rejects.toThrow();
  });

  it('throws (fatal) when onopen sees a 401', async () => {
    renderHook(() => useRunEventsSse('run1'), {
      wrapper: makeWrapper({ queryClient: qc }),
    });
    await waitFor(() => expect(mockFetchEventSource).toHaveBeenCalledTimes(1));

    const onopen = mockFetchEventSource.mock.calls[0][1]?.onopen as
      | ((res: { ok: boolean; status: number; headers: { get: (k: string) => string | null } }) => Promise<void>)
      | undefined;

    await expect(
      onopen!({
        ok: false,
        status: 401,
        headers: { get: () => 'text/html' },
      }),
    ).rejects.toThrow();
  });

  // EVALUI-TEST-001: the only prior 401 test ran under cookie-mode
  // TEST_CONFIG, so isHeader was false and the re-resolve/reconnect branch
  // (lines 142-157) was never entered — control went straight to the fatal
  // throw. Header mode must instead re-resolve getHeaders() and open a FRESH
  // fetchEventSource call rather than giving up.
  it('re-resolves getHeaders and reconnects on a header-mode 401 (does not give up immediately)', async () => {
    let tokenCalls = 0;
    const headerConfig = {
      baseURL: 'http://test.local/api',
      auth: {
        mode: 'header' as const,
        getHeaders: () => {
          tokenCalls += 1;
          return Promise.resolve({ Authorization: `Bearer token-${tokenCalls}` });
        },
      },
    };

    renderHook(() => useRunEventsSse('run1'), {
      wrapper: makeWrapper({ config: headerConfig, queryClient: qc }),
    });

    await waitFor(() => expect(mockFetchEventSource).toHaveBeenCalledTimes(1));
    expect(mockFetchEventSource.mock.calls[0][1].headers).toEqual({ Authorization: 'Bearer token-1' });

    const onopen = mockFetchEventSource.mock.calls[0][1]?.onopen as
      | ((res: { ok: boolean; status: number; headers: { get: (k: string) => string | null } }) => Promise<void>)
      | undefined;

    await expect(
      onopen!({ ok: false, status: 401, headers: { get: () => null } }),
    ).rejects.toThrow();

    // Reconnect fires with a FRESHLY resolved token, not a replay of the stale one.
    await waitFor(() => expect(mockFetchEventSource).toHaveBeenCalledTimes(2));
    expect(mockFetchEventSource.mock.calls[1][1].headers).toEqual({ Authorization: 'Bearer token-2' });
  });

  // The other half of the same safety mechanism: a host whose getHeaders keeps
  // returning an invalid token must not spin forever. After
  // MAX_TOKEN_REFRESH_RECONNECTS (2) reconnect attempts, the 3rd 401 must give
  // up (fatal, no further fetchEventSource call).
  it('gives up after MAX_TOKEN_REFRESH_RECONNECTS header-mode 401s (bounded, no infinite reconnect loop)', async () => {
    const headerConfig = {
      baseURL: 'http://test.local/api',
      auth: {
        mode: 'header' as const,
        getHeaders: () => Promise.resolve({ Authorization: 'Bearer always-invalid' }),
      },
    };

    renderHook(() => useRunEventsSse('run1'), {
      wrapper: makeWrapper({ config: headerConfig, queryClient: qc }),
    });

    await waitFor(() => expect(mockFetchEventSource).toHaveBeenCalledTimes(1));

    const fire401 = async (callIndex: number) => {
      const onopen = mockFetchEventSource.mock.calls[callIndex][1]?.onopen as
        | ((res: { ok: boolean; status: number; headers: { get: (k: string) => string | null } }) => Promise<void>)
        | undefined;
      await expect(
        onopen!({ ok: false, status: 401, headers: { get: () => null } }),
      ).rejects.toThrow();
    };

    // 1st 401: reconnect #1 (tokenRefreshReconnects 0 -> 1).
    await fire401(0);
    await waitFor(() => expect(mockFetchEventSource).toHaveBeenCalledTimes(2));

    // 2nd 401: reconnect #2 (tokenRefreshReconnects 1 -> 2), hits the bound.
    await fire401(1);
    await waitFor(() => expect(mockFetchEventSource).toHaveBeenCalledTimes(3));

    // 3rd 401: bound already at MAX (2) — falls through to the plain fatal
    // 401/403 branch instead of scheduling another reconnect.
    await fire401(2);

    // Give any errant reconnect microtask a chance to run, then confirm no 4th call.
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(mockFetchEventSource).toHaveBeenCalledTimes(3);
  });

  // A fatal error surfaced from onopen must be rethrown by onerror so
  // fetchEventSource stops retrying.
  it('rethrows a fatal error in onerror (stops the retry loop)', async () => {
    renderHook(() => useRunEventsSse('run1'), {
      wrapper: makeWrapper({ queryClient: qc }),
    });
    await waitFor(() => expect(mockFetchEventSource).toHaveBeenCalledTimes(1));

    const onopen = mockFetchEventSource.mock.calls[0][1]?.onopen as
      | ((res: { ok: boolean; status: number; headers: { get: (k: string) => string | null } }) => Promise<void>)
      | undefined;
    const onerror = mockFetchEventSource.mock.calls[0][1]?.onerror as
      | ((err: unknown) => number | void)
      | undefined;

    let fatal: unknown;
    try {
      await onopen!({ ok: false, status: 403, headers: { get: () => null } });
    } catch (e) {
      fatal = e;
    }
    expect(fatal).toBeDefined();
    // onerror must rethrow the same fatal error (not swallow + retry).
    expect(() => onerror!(fatal)).toThrow();
  });

  // LOW (auth-mode reconnect): switching cookie <-> header must reopen the
  // stream so the next request uses the correct credentials path. The effect
  // depends on config.auth.mode, so re-rendering the provider with a new mode
  // tears down the old connection and opens a new one.
  it('reconnects when auth.mode changes (cookie -> header)', async () => {
    const cookieConfig = {
      baseURL: 'http://test.local/api',
      auth: { mode: 'cookie' as const },
    };
    const headerConfig = {
      baseURL: 'http://test.local/api',
      auth: {
        mode: 'header' as const,
        getHeaders: () => Promise.resolve({ Authorization: 'Bearer x' }),
      },
    };

    let current: typeof cookieConfig | typeof headerConfig = cookieConfig;
    const Harness = () => {
      useRunEventsSse('run1');
      return null;
    };
    const { rerender } = renderHook(() => null, {
      wrapper: () => (
        <EvalSvcProvider config={current} queryClient={qc}>
          <MemoryRouter>
            <Harness />
          </MemoryRouter>
        </EvalSvcProvider>
      ),
    });
    await waitFor(() => expect(mockFetchEventSource).toHaveBeenCalledTimes(1));

    current = headerConfig;
    rerender();
    // Mode flip => provider recreates client + effect re-fires => a second
    // connection is opened.
    await waitFor(() => expect(mockFetchEventSource).toHaveBeenCalledTimes(2));
  });

  it('uses credentials:include and no extra headers in cookie mode', async () => {
    renderHook(() => useRunEventsSse('run1'), {
      wrapper: makeWrapper({ queryClient: qc }), // TEST_CONFIG uses cookie mode
    });

    await waitFor(() => expect(mockFetchEventSource).toHaveBeenCalledTimes(1));

    const [, options] = mockFetchEventSource.mock.calls[0];
    expect(options.credentials).toBe('include');
    expect(options.headers).toEqual({});
    // Security invariant: no bearer token must leak onto a cookie-mode (potentially
    // cross-origin) SSE request. Asserted explicitly so a future change that adds a
    // benign default header to the object still keeps Authorization absent (04-F4).
    expect((options.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  describe('comes back by itself', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.spyOn(console, 'warn').mockImplementation(() => {});
    });
    afterEach(() => {
      vi.useRealTimers();
      vi.restoreAllMocks();
    });
    const connections = () => mockFetchEventSource.mock.calls.length;
    const last = () => mockFetchEventSource.mock.calls.at(-1)![1];
    const answer = (status: number, headers: Record<string, string> = {}) =>
      last().onopen(new Response(null, { status, headers })).then(() => 'open', (err: unknown) => {
        try {
          return last().onerror(err) as number;
        } catch {
          return 'given up';
        }
      });
    const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

    it('when the server ends the stream of a run that goes on, with fresh headers (eval-svc-ui-004-01)', async () => {
      let token = 0;
      const config = { baseURL: 'http://test.local/api', auth: { mode: 'header' as const, getHeaders: () => Promise.resolve({ Authorization: `Bearer ${++token}` }) } };
      const { unmount } = renderHook(() => useRunEventsSse('run1'), { wrapper: makeWrapper({ config, queryClient: qc }) });
      await wait(0);
      last().onclose();
      await wait(2000);
      expect(connections()).toBe(2);
      expect(last().headers).toEqual({ Authorization: 'Bearer 2' });

      last().onclose();
      unmount();
      await wait(60_000);
      expect(connections()).toBe(2);
    });

    it('but not after the run is complete', async () => {
      renderHook(() => useRunEventsSse('run1'), { wrapper: makeWrapper({ queryClient: qc }) });
      await wait(0);
      act(() => last().onmessage({ data: JSON.stringify({ type: 'run.completed', status: 'COMPLETED' }) }));
      last().onclose();
      await wait(60_000);
      expect(connections()).toBe(1);
    });

    it.each([408, 429, 500, 502, 503, 504])('after a %i, each time a bit later (eval-svc-ui-004-03)', async (status) => {
      renderHook(() => useRunEventsSse('run1'), { wrapper: makeWrapper({ queryClient: qc }) });
      await wait(0);
      await answer(status);
      await wait(1999);
      expect(connections()).toBe(1);
      await wait(1);
      expect(connections()).toBe(2);
      await answer(status);
      await wait(3999);
      expect(connections()).toBe(2);
      await wait(1);
      expect(connections()).toBe(3);
    });

    it('not before the time the server asks for', async () => {
      renderHook(() => useRunEventsSse('run1'), { wrapper: makeWrapper({ queryClient: qc }) });
      await wait(0);
      await answer(429, { 'retry-after': '20' });
      await wait(19_999);
      expect(connections()).toBe(1);
      await wait(1);
      expect(connections()).toBe(2);
    });

    it.each<[string, object]>([
      ['the error that svc sends when eval-svc refuses', { status: 404 }],
      ['the snapshot that every connection gets', { type: 'run.snapshot', runId: 'run1', status: 'RUNNING', totalCells: 1, completedCells: 0, passedCells: 0, failedCells: 0, erroredCells: 0, totalCostUsd: 0 }],
      ['nothing', null as unknown as object],
    ])('each time later when the stream ends after %s (eval-svc-ui-928-02)', async (_what, frame) => {
      renderHook(() => useRunEventsSse('run1'), { wrapper: makeWrapper({ queryClient: qc }) });
      await wait(0);
      const endAfter = (data: unknown) => {
        act(() => last().onmessage({ data: JSON.stringify(data) }));
        last().onclose();
      };
      endAfter(frame);
      await wait(2000);
      expect(connections()).toBe(2);
      endAfter(frame);
      await wait(3999);
      expect(connections()).toBe(2);
      await wait(1);
      expect(connections()).toBe(3);

    });

    const open = () => last().onopen(new Response(null, { status: 200, headers: { 'content-type': 'text/event-stream' } }));

    it('rarely, when the streams break off soon, whatever comes in them (svc-050-02)', async () => {
      renderHook(() => useRunEventsSse('run1'), { wrapper: makeWrapper({ queryClient: qc }) });
      let seen = 0;
      for (let second = 0; second < 120; second++) {
        if (connections() > seen) {
          seen = connections();
          await act(open);
          act(() => last().onmessage({ data: JSON.stringify({ type: 'cell.status', cellId: 'cell1', status: 'RUNNING' }) }));
          await wait(500);
          last().onclose();
        }
        await wait(1000);
      }
      expect(connections()).toBeLessThanOrEqual(8); // after 2, 4, 8, 16, 30, 30 and 30 s
    });

    it('soon again, once a stream was open for ten seconds', async () => {
      renderHook(() => useRunEventsSse('run1'), { wrapper: makeWrapper({ queryClient: qc }) });
      await wait(0);
      last().onclose();
      await wait(2000);
      last().onclose();
      await wait(4000);
      expect(connections()).toBe(3);

      await act(open);
      await wait(10_000);
      last().onclose();
      await wait(2000);
      expect(connections()).toBe(4);

      // That time counts once: when the next connections do not even open, the waits grow again.
      last().onclose();
      await wait(3999);
      expect(connections()).toBe(4);
      await wait(1);
      expect(connections()).toBe(5);
    });

    it.each<[string, () => Promise<Response>]>([
      ['fails', () => Promise.reject(new TypeError('Failed to fetch'))],
      ['breaks off', () => Promise.resolve(new Response(new ReadableStream({ start: (c) => { c.enqueue(new TextEncoder().encode('data: {"type":"cell.status","cellId":"cell1","status":"RUNNING"}\n\n')); setTimeout(() => c.error(new TypeError('network error')), 100); } }), { headers: { 'content-type': 'text/event-stream' } }))],
      ['ends', () => Promise.resolve(new Response('data: {"type":"cell.status","cellId":"cell1","status":"RUNNING"}\n\n', { headers: { 'content-type': 'text/event-stream' } }))],
    ])('with the real library too, when each connection %s', async (_what, answers) => {
      const real = await vi.importActual<typeof FetchEventSource>('@microsoft/fetch-event-source');
      mockFetchEventSource.mockImplementation(real.fetchEventSource);
      const fetch = vi.fn(answers);
      vi.stubGlobal('fetch', fetch);
      try {
        const { unmount } = renderHook(() => useRunEventsSse('run1'), { wrapper: makeWrapper({ queryClient: qc }) });
        await wait(120_000);
        expect(fetch.mock.calls.length).toBeGreaterThanOrEqual(5);
        expect(fetch.mock.calls.length).toBeLessThanOrEqual(8); // after 2, 4, 8, 16, 30, 30 and 30 s
        unmount();
      } finally {
        vi.unstubAllGlobals();
        mockFetchEventSource.mockReset();
      }
    });

    it('later each time when the connection fails, and with fresh headers (svc-050-03)', async () => {
      let token = 0;
      const config = { baseURL: 'http://test.local/api', auth: { mode: 'header' as const, getHeaders: () => Promise.resolve({ Authorization: `Bearer ${++token}` }) } };
      renderHook(() => useRunEventsSse('run1'), { wrapper: makeWrapper({ config, queryClient: qc }) });
      await wait(0);
      const fail = () => expect(() => last().onerror(new TypeError('Failed to fetch'))).toThrow();
      fail();
      await wait(2000);
      expect(connections()).toBe(2);
      expect(last().headers).toEqual({ Authorization: 'Bearer 2' });
      fail();
      await wait(3999);
      expect(connections()).toBe(2);
      await wait(1);
      expect(connections()).toBe(3);
    });

    it('not at once when the server asks for more time than a timer can hold (eval-svc-ui-928-03)', async () => {
      renderHook(() => useRunEventsSse('run1'), { wrapper: makeWrapper({ queryClient: qc }) });
      await wait(0);
      await answer(429, { 'retry-after': String(30 * 24 * 3600) });
      await wait(60_000);
      expect(connections()).toBe(1);
    });

    it.each([400, 403, 404])('but gives up after a %i', async (status) => {
      renderHook(() => useRunEventsSse('run1'), { wrapper: makeWrapper({ queryClient: qc }) });
      await wait(0);
      expect(await answer(status)).toBe('given up');
      await wait(60_000);
      expect(connections()).toBe(1);
    });
  });
});

// H1 integration test: useRunCells (with params suffix) + useRunEventsSse together
describe('useRunEventsSse + useRunCells integration (H1 cache key match)', () => {
  let qc: QueryClient;

  beforeEach(() => {
    qc = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: 30_000, staleTime: 0 },
        mutations: { retry: false },
      },
    });
    mockFetchEventSource.mockReset();
    mockFetchEventSource.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('SSE cell.completed event updates cells fetched by useRunCells with params suffix', async () => {
    const CELL_PENDING = {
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

    // MSW intercept: first GET (initial fetch) returns PENDING. After the SSE
    // cell.completed event fires the hook invalidates the cells query — the
    // second GET reflects what the worker has now written to the DB (PASSED).
    let callCount = 0;
    server.use(
      http.get('http://test.local/api/runs/run1/cells', () => {
        callCount++;
        const cell =
          callCount === 1
            ? CELL_PENDING
            : { ...CELL_PENDING, status: 'PASSED' };
        return HttpResponse.json({ items: [cell], nextCursor: null });
      }),
    );

    const wrapper = makeWrapper({ queryClient: qc });

    // Mount useRunCells with a status filter — this stores data under
    // [...cacheKeys.runs.cells('run1'), { status: 'PENDING' }] (4-element key)
    const { result: cellsResult } = renderHook(
      () => useRunCells('run1', { status: 'PENDING' }),
      { wrapper },
    );

    // Wait for useRunCells to finish fetching
    await waitFor(() => expect(cellsResult.current.isSuccess).toBe(true));
    expect(cellsResult.current.data?.items[0].status).toBe('PENDING');

    // Mount useRunEventsSse — this opens the SSE stream
    renderHook(() => useRunEventsSse('run1'), { wrapper });
    await waitFor(() => expect(mockFetchEventSource).toHaveBeenCalledTimes(1));

    // Fire a cell.completed SSE event
    const onmessage = mockFetchEventSource.mock.calls[0][1]?.onmessage as
      | ((ev: { data: string }) => void)
      | undefined;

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

    // useRunCells data must reflect the updated status — the 4-element key was patched
    await waitFor(() => {
      expect(cellsResult.current.data?.items[0].status).toBe('PASSED');
    });
  });
});
