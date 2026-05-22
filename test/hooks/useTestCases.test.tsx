import { describe, it, expect } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../setup';
import { makeWrapper } from '../test-utils';
import { useTestCases } from '../../src/hooks/useTestCases';
import { useTestCase } from '../../src/hooks/useTestCase';
import { useCreateTestCase } from '../../src/hooks/useCreateTestCase';
import { useUpdateTestCase } from '../../src/hooks/useUpdateTestCase';

const TEST_CASE = {
  id: 'tc1',
  name: 'My test',
  description: null,
  systemPrompt: 'sys',
  userPrompt: 'usr',
  inputData: 'data',
  evalType: 'JSON_EXACT',
  expectedJson: { foo: 'bar' },
  evalPrompt: null,
  models: [{ provider: 'ANTHROPIC', modelId: 'claude-3-5-sonnet' }],
  fieldOverrides: null,
  tags: [],
  enabled: true,
  createdBy: null,
  updatedBy: null,
  createdAt: '2026-05-22T00:00:00Z',
  updatedAt: '2026-05-22T00:00:00Z',
};

describe('useTestCases', () => {
  it('returns items from GET /test-cases', async () => {
    server.use(
      http.get('http://test.local/api/test-cases', () =>
        HttpResponse.json({ items: [TEST_CASE], nextCursor: null }),
      ),
    );

    const { result } = renderHook(() => useTestCases(), { wrapper: makeWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.items).toHaveLength(1);
    expect(result.current.data?.items[0].name).toBe('My test');
  });

  it('passes search param in query string', async () => {
    let seenUrl = '';
    server.use(
      http.get('http://test.local/api/test-cases', ({ request }) => {
        seenUrl = request.url;
        return HttpResponse.json({ items: [], nextCursor: null });
      }),
    );

    const { result } = renderHook(() => useTestCases({ search: 'foo' }), { wrapper: makeWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(seenUrl).toContain('search=foo');
  });
});

describe('useTestCase', () => {
  it('returns a single test case', async () => {
    server.use(
      http.get('http://test.local/api/test-cases/tc1', () =>
        HttpResponse.json(TEST_CASE),
      ),
    );

    const { result } = renderHook(() => useTestCase('tc1'), { wrapper: makeWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.id).toBe('tc1');
  });
});

describe('useCreateTestCase', () => {
  it('POSTs and returns the created test case', async () => {
    server.use(
      http.post('http://test.local/api/test-cases', () =>
        HttpResponse.json(TEST_CASE, { status: 201 }),
      ),
    );

    const { result } = renderHook(() => useCreateTestCase(), { wrapper: makeWrapper() });
    result.current.mutate({
      name: 'My test',
      systemPrompt: 'sys',
      userPrompt: 'usr',
      inputData: 'data',
      evalType: 'JSON_EXACT' as never,
      models: [{ provider: 'ANTHROPIC' as never, modelId: 'claude-3-5-sonnet' }],
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.id).toBe('tc1');
  });
});

describe('useUpdateTestCase', () => {
  it('PATCHes and returns the updated test case', async () => {
    server.use(
      http.patch('http://test.local/api/test-cases/tc1', () =>
        HttpResponse.json({ ...TEST_CASE, name: 'Updated' }),
      ),
    );

    const { result } = renderHook(() => useUpdateTestCase(), { wrapper: makeWrapper() });
    result.current.mutate({ id: 'tc1', dto: { name: 'Updated' } });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.name).toBe('Updated');
  });
});
