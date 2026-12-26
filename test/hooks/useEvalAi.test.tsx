import { describe, it, expect, vi, afterEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../setup';
import { makeWrapper, TEST_CONFIG } from '../test-utils';
import {
  parseEvalAiStreamChunk,
  streamEvalAiChat,
  useEvalAiStatus,
  type EvalAiToolCall,
} from '../../src/hooks/useEvalAi';

function sseStreamFromChunks(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
}

describe('useEvalAiStatus', () => {
  it('fetches GET /ai/status', async () => {
    server.use(
      http.get('http://test.local/api/ai/status', () =>
        HttpResponse.json({
          enabled: true,
          provider: 'ANTHROPIC',
          model: 'claude-sonnet-4-6',
        }),
      ),
    );

    const { result } = renderHook(() => useEvalAiStatus(), {
      wrapper: makeWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({
      enabled: true,
      provider: 'ANTHROPIC',
      model: 'claude-sonnet-4-6',
    });
  });
});

describe('parseEvalAiStreamChunk', () => {
  it('parses text-delta events', () => {
    expect(
      parseEvalAiStreamChunk('data: {"type":"text-delta","id":"1","delta":"Hello"}'),
    ).toEqual({ type: 'text-delta', delta: 'Hello' });
  });

  it('parses tool-input-available and tool-output-available events', () => {
    expect(
      parseEvalAiStreamChunk(
        'data: {"type":"tool-input-available","toolCallId":"tc-1","toolName":"list_runs","input":{}}',
      ),
    ).toEqual({
      type: 'tool-call',
      toolCall: { toolCallId: 'tc-1', toolName: 'list_runs', state: 'running' },
    });

    expect(
      parseEvalAiStreamChunk(
        'data: {"type":"tool-output-available","toolCallId":"tc-1","output":[]}',
      ),
    ).toEqual({
      type: 'tool-call',
      toolCall: { toolCallId: 'tc-1', toolName: '', state: 'done' },
    });

    expect(
      parseEvalAiStreamChunk(
        'data: {"type":"tool-output-available","toolCallId":"tc-2","toolName":"get_run","output":{}}',
      ),
    ).toEqual({
      type: 'tool-call',
      toolCall: { toolCallId: 'tc-2', toolName: 'get_run', state: 'done' },
    });

    expect(
      parseEvalAiStreamChunk(
        'data: {"type":"tool-input-available","toolCallId":"tc-3"}',
      ),
    ).toEqual({
      type: 'tool-call',
      toolCall: { toolCallId: 'tc-3', toolName: '', state: 'running' },
    });
  });

  it('parses error events', () => {
    expect(
      parseEvalAiStreamChunk('data: {"type":"error","errorText":"Rate limited"}'),
    ).toEqual({ type: 'error', errorText: 'Rate limited' });
  });

  it('ignores blanks, comments, [DONE], malformed, non-object, and unknown chunks', () => {
    expect(parseEvalAiStreamChunk('')).toBeNull();
    expect(parseEvalAiStreamChunk('   ')).toBeNull();
    expect(parseEvalAiStreamChunk(': keepalive')).toBeNull();
    expect(parseEvalAiStreamChunk('event: message')).toBeNull();
    expect(parseEvalAiStreamChunk('data:')).toBeNull();
    expect(parseEvalAiStreamChunk('data: [DONE]')).toBeNull();
    expect(parseEvalAiStreamChunk('data: {not-json')).toBeNull();
    expect(parseEvalAiStreamChunk('data: null')).toBeNull();
    expect(parseEvalAiStreamChunk('data: "hello"')).toBeNull();
    expect(parseEvalAiStreamChunk('data: {"type":"finish"}')).toBeNull();
    expect(parseEvalAiStreamChunk('data: {"type":"text-delta","delta":123}')).toBeNull();
  });
});

describe('streamEvalAiChat', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('streams chunks across boundaries with header auth and strips trailing slashes', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        sseStreamFromChunks([
          'data: {"type":"tool-input-available","toolCallId":"t1","toolName":"list_test_cases"}\n',
          'data: {"type":"text-delta","delta":"Hel',
          'lo "}\ndata: {"type":"tool-output-available","toolCallId":"t1"}\n',
          'data: {"type":"text-delta","delta":"world"}\n',
          'data: {"type":"error","errorText":"partial err"}\n',
          'data: {"type":"text-delta","delta":"!"}',
        ]),
        {
          status: 200,
          headers: { 'Content-Type': 'text/event-stream' },
        },
      ),
    );

    const deltas: string[] = [];
    const tools: EvalAiToolCall[] = [];
    const errors: string[] = [];

    await streamEvalAiChat(
      {
        ...TEST_CONFIG,
        baseURL: 'http://test.local/api///',
        auth: {
          mode: 'header',
          getHeaders: async () => ({ Authorization: 'Bearer tok-123' }),
        },
      },
      [{ role: 'user', content: 'Hi' }],
      {
        onTextDelta: (d) => deltas.push(d),
        onToolCall: (tc) => tools.push(tc),
        onError: (e) => errors.push(e),
      },
    );

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://test.local/api/ai/chat',
      expect.objectContaining({
        method: 'POST',
        credentials: 'same-origin',
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
          Authorization: 'Bearer tok-123',
        }),
        body: JSON.stringify({ messages: [{ role: 'user', content: 'Hi' }] }),
      }),
    );
    expect(deltas.join('')).toBe('Hello world!');
    expect(tools).toEqual([
      { toolCallId: 't1', toolName: 'list_test_cases', state: 'running' },
      { toolCallId: 't1', toolName: '', state: 'done' },
    ]);
    expect(errors).toEqual(['partial err']);
  });

  it('uses include credentials in cookie mode', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(sseStreamFromChunks(['data: [DONE]\n']), { status: 200 }),
    );

    await streamEvalAiChat(
      { ...TEST_CONFIG, auth: { mode: 'cookie' } },
      [{ role: 'user', content: 'Status?' }],
      {},
    );

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://test.local/api/ai/chat',
      expect.objectContaining({ credentials: 'include' }),
    );
  });

  it('throws readable errors for non-OK HTTP responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'No API key configured' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: ['bad one', 'bad two'] }), {
          status: 400,
        }),
      )
      .mockResolvedValueOnce(new Response('Plain failure', { status: 500 }))
      .mockResolvedValueOnce(new Response('x'.repeat(260), { status: 502 }))
      .mockResolvedValueOnce(new Response('', { status: 403 }));

    await expect(
      streamEvalAiChat(TEST_CONFIG, [], {}),
    ).rejects.toThrow('No API key configured');
    await expect(
      streamEvalAiChat(TEST_CONFIG, [], {}),
    ).rejects.toThrow('bad one; bad two');
    await expect(
      streamEvalAiChat(TEST_CONFIG, [], {}),
    ).rejects.toThrow('Plain failure');
    await expect(
      streamEvalAiChat(TEST_CONFIG, [], {}),
    ).rejects.toThrow('HTTP 502');
    await expect(
      streamEvalAiChat(TEST_CONFIG, [], {}),
    ).rejects.toThrow('HTTP 403');
  });

  it('throws when response body is unavailable', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(null, { status: 200 }),
    );

    await expect(
      streamEvalAiChat(TEST_CONFIG, [], {}),
    ).rejects.toThrow('Streaming response body is unavailable');
  });

  it('forwards AbortSignal and rejects with AbortError when aborted', async () => {
    const ctrl = new AbortController();
    vi.spyOn(globalThis, 'fetch').mockImplementation((_url, init) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const err = new Error('aborted');
          err.name = 'AbortError';
          reject(err);
        });
      });
    });

    const promise = streamEvalAiChat(TEST_CONFIG, [], { signal: ctrl.signal });
    ctrl.abort();
    await expect(promise).rejects.toMatchObject({ name: 'AbortError' });
  });
});
