import { describe, it, expect } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../setup';
import { makeWrapper } from '../test-utils';
import { useLatestRunForTestCase } from '../../src/hooks/useLatestRunForTestCase';

describe('useLatestRunForTestCase', () => {
  it('returns the latest run on 200', async () => {
    server.use(
      http.get('http://test.local/api/test-cases/tc1/runs/latest', () =>
        HttpResponse.json({ id: 'run1', testCaseId: 'tc1', status: 'COMPLETED' }),
      ),
    );

    const { result } = renderHook(() => useLatestRunForTestCase('tc1'), {
      wrapper: makeWrapper(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.id).toBe('run1');
  });

  // A 404 means "no run yet" — it must resolve to null (empty state), not
  // throw. The 404 branch keys on axios.isAxiosError so it survives the
  // peerDep cross-realm hazard (the host app may bundle a different axios).
  it('maps a 404 to null (no run yet) rather than throwing', async () => {
    server.use(
      http.get('http://test.local/api/test-cases/tc1/runs/latest', () =>
        HttpResponse.json({ message: 'not found' }, { status: 404 }),
      ),
    );

    const { result } = renderHook(() => useLatestRunForTestCase('tc1'), {
      wrapper: makeWrapper(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeNull();
  });

  it('rethrows a non-404 error', async () => {
    server.use(
      http.get('http://test.local/api/test-cases/tc1/runs/latest', () =>
        HttpResponse.json({ message: 'boom' }, { status: 500 }),
      ),
    );

    const { result } = renderHook(() => useLatestRunForTestCase('tc1'), {
      wrapper: makeWrapper(),
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
