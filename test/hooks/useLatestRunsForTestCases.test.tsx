import { describe, it, expect } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../setup';
import { makeWrapper } from '../test-utils';
import { useLatestRunsForTestCases } from '../../src/hooks/useLatestRunsForTestCases';

describe('useLatestRunsForTestCases (batch — N+1 fix)', () => {
  it('issues a SINGLE request for all ids and returns a testCaseId→run map', async () => {
    let callCount = 0;
    let receivedIds: string | null = null;
    server.use(
      http.get('http://test.local/api/runs/latest', ({ request }) => {
        callCount += 1;
        receivedIds = new URL(request.url).searchParams.get('testCaseIds');
        return HttpResponse.json([
          { id: 'runA', testCaseId: 'tc-a', status: 'COMPLETED' },
          { id: 'runB', testCaseId: 'tc-b', status: 'FAILED' },
        ]);
      }),
    );

    const { result } = renderHook(
      // intentionally passing a duplicate + unsorted to exercise dedupe/sort
      () => useLatestRunsForTestCases(['tc-b', 'tc-a', 'tc-a', 'tc-c']),
      { wrapper: makeWrapper() },
    );

    await waitFor(() => expect(result.current.byTestCaseId.size).toBe(2));

    // ONE request, not one-per-id (the whole point of the fix).
    expect(callCount).toBe(1);
    // Deduped + sorted on the wire.
    expect(receivedIds).toBe('tc-a,tc-b,tc-c');

    expect(result.current.byTestCaseId.get('tc-a')?.id).toBe('runA');
    expect(result.current.byTestCaseId.get('tc-b')?.id).toBe('runB');
    // tc-c had no run → absent from the map.
    expect(result.current.byTestCaseId.has('tc-c')).toBe(false);
  });

  it('does not fire a request when there are no ids', async () => {
    let callCount = 0;
    server.use(
      http.get('http://test.local/api/runs/latest', () => {
        callCount += 1;
        return HttpResponse.json([]);
      }),
    );

    const { result } = renderHook(() => useLatestRunsForTestCases([]), {
      wrapper: makeWrapper(),
    });

    // Empty id set → disabled query, no loading, no request.
    expect(result.current.isLoading).toBe(false);
    expect(result.current.byTestCaseId.size).toBe(0);
    // Give any (incorrect) fetch a tick to fire.
    await new Promise((r) => setTimeout(r, 20));
    expect(callCount).toBe(0);
  });
});
