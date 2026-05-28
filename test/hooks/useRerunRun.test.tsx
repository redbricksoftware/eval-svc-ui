import { describe, it, expect, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { QueryClient } from '@tanstack/react-query';
import { server } from '../setup';
import { makeWrapper } from '../test-utils';
import { useRerunRun } from '../../src/hooks/useRerunRun';

describe('useRerunRun', () => {
  it('POSTs to /test-cases/:id/run and returns the new runId', async () => {
    server.use(
      http.post('http://test.local/api/test-cases/tc1/run', () =>
        HttpResponse.json({ runId: 'run-new' }, { status: 201 }),
      ),
    );
    const { result } = renderHook(() => useRerunRun(), { wrapper: makeWrapper() });
    result.current.mutate({ testCaseId: 'tc1' });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.runId).toBe('run-new');
  });

  // quality: useRerunRun must invalidate the test-cases list (like useSaveAndRun)
  // so the LastResultBadge on the list reflects the new run, not stale data.
  it('invalidates latestRun, history, and the test cases list on success', async () => {
    server.use(
      http.post('http://test.local/api/test-cases/tc1/run', () =>
        HttpResponse.json({ runId: 'run-new' }, { status: 201 }),
      ),
    );
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    const spy = vi.spyOn(qc, 'invalidateQueries');
    const { result } = renderHook(() => useRerunRun(), {
      wrapper: makeWrapper({ queryClient: qc }),
    });
    result.current.mutate({ testCaseId: 'tc1' });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const keys = spy.mock.calls.map((c) => c[0]);
    expect(keys).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ queryKey: ['evalSvc', 'testCases', 'tc1', 'runs', 'latest'] }),
        expect.objectContaining({ queryKey: ['evalSvc', 'testCases', 'tc1', 'runs'] }),
        expect.objectContaining({ queryKey: ['evalSvc', 'testCases'] }),
      ]),
    );
  });
});
