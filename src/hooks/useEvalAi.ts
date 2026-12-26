import { useQuery } from '@tanstack/react-query';
import type { EvalAiStatusDTO } from '@redbricksoftware/eval-svc-sdk/types';
import { useEvalSvc } from '../provider/evalSvcContext';
import type { EvalSvcConfig } from '../provider/config';
import { cacheKeys } from './cacheKeys';

export interface EvalAiToolCall {
  toolCallId: string;
  toolName: string;
  state: 'running' | 'done';
}

export interface EvalAiStreamEvent {
  type: 'text-delta' | 'tool-call' | 'error';
  delta?: string;
  toolCall?: EvalAiToolCall;
  errorText?: string;
}

export interface EvalAiChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface StreamEvalAiChatCallbacks {
  onTextDelta?: (delta: string) => void;
  onToolCall?: (toolCall: EvalAiToolCall) => void;
  onError?: (errorText: string) => void;
  signal?: AbortSignal;
}

/**
 * Checks whether the eval-svc Read-Only AI Copilot is configured and which
 * provider/model it uses.
 */
export function useEvalAiStatus() {
  const { http } = useEvalSvc();
  return useQuery<EvalAiStatusDTO>({
    queryKey: cacheKeys.aiStatus(),
    queryFn: async () => {
      const res = await http.get<EvalAiStatusDTO>('/ai/status');
      return res.data;
    },
  });
}

/**
 * Parses a single SSE line from a Vercel AI SDK v5 UIMessage Stream.
 * Returns null for blank lines, comments, `[DONE]`, malformed JSON, or
 * unrecognized chunk types.
 */
export function parseEvalAiStreamChunk(line: string): EvalAiStreamEvent | null {
  const trimmed = line.trim();
  if (!trimmed || !trimmed.startsWith('data:')) {
    return null;
  }
  const payload = trimmed.slice(5).trim();
  if (!payload || payload === '[DONE]') {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(payload);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== 'object') {
    return null;
  }
  const event = parsed as Record<string, unknown>;

  if (event.type === 'text-delta' && typeof event.delta === 'string') {
    return { type: 'text-delta', delta: event.delta };
  }

  if (event.type === 'tool-input-available' && typeof event.toolCallId === 'string') {
    return {
      type: 'tool-call',
      toolCall: {
        toolCallId: event.toolCallId,
        toolName: typeof event.toolName === 'string' ? event.toolName : '',
        state: 'running',
      },
    };
  }

  if (event.type === 'tool-output-available' && typeof event.toolCallId === 'string') {
    return {
      type: 'tool-call',
      toolCall: {
        toolCallId: event.toolCallId,
        toolName: typeof event.toolName === 'string' ? event.toolName : '',
        state: 'done',
      },
    };
  }

  if (event.type === 'error' && typeof event.errorText === 'string') {
    return { type: 'error', errorText: event.errorText };
  }

  return null;
}

function dispatchStreamLine(line: string, callbacks: StreamEvalAiChatCallbacks): void {
  const event = parseEvalAiStreamChunk(line);
  if (!event) return;
  if (event.type === 'text-delta' && event.delta !== undefined) {
    callbacks.onTextDelta?.(event.delta);
  } else if (event.type === 'tool-call' && event.toolCall) {
    callbacks.onToolCall?.(event.toolCall);
  } else if (event.type === 'error' && event.errorText !== undefined) {
    callbacks.onError?.(event.errorText);
  }
}

async function readHttpErrorMessage(res: Response): Promise<string> {
  const text = await res.text().catch(() => '');
  if (!text) return `HTTP ${res.status}`;
  try {
    const parsed = JSON.parse(text) as { message?: string | string[] };
    if (Array.isArray(parsed.message)) {
      return parsed.message.join('; ');
    }
    if (typeof parsed.message === 'string' && parsed.message.trim()) {
      return parsed.message;
    }
  } catch {
    // Non-JSON error body — fall through to HTTP status message.
  }
  return text.length > 240 ? `HTTP ${res.status}` : text;
}

/**
 * Streams a chat completion from `POST /ai/chat` using the provider's auth
 * config (cookie credentials or dynamic header resolver) and native `fetch`.
 */
export async function streamEvalAiChat(
  config: EvalSvcConfig,
  messages: EvalAiChatMessage[],
  callbacks: StreamEvalAiChatCallbacks,
): Promise<void> {
  const url = `${config.baseURL.replace(/\/+$/, '')}/ai/chat`;
  const isHeader = config.auth.mode === 'header';
  const extraHeaders: Record<string, string> =
    config.auth.mode === 'header' ? await config.auth.getHeaders() : {};

  const res = await fetch(url, {
    method: 'POST',
    credentials: isHeader ? 'same-origin' : 'include',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      ...extraHeaders,
    },
    body: JSON.stringify({ messages }),
    signal: callbacks.signal,
  });

  if (!res.ok) {
    throw new Error(await readHttpErrorMessage(res));
  }

  if (!res.body) {
    throw new Error('Streaming response body is unavailable');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        dispatchStreamLine(line, callbacks);
      }
    }
    buffer += decoder.decode();
    if (buffer.trim()) {
      dispatchStreamLine(buffer, callbacks);
    }
  } finally {
    reader.releaseLock();
  }
}
