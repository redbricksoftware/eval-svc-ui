import { EvalAiStatusDTO } from '@redbricksoftware/eval-svc-sdk/types';
import { EvalSvcConfig } from '../provider/config';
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
export declare function useEvalAiStatus(): import('@tanstack/react-query').UseQueryResult<EvalAiStatusDTO, Error>;
/**
 * Parses a single SSE line from a Vercel AI SDK v5 UIMessage Stream.
 * Returns null for blank lines, comments, `[DONE]`, malformed JSON, or
 * unrecognized chunk types.
 */
export declare function parseEvalAiStreamChunk(line: string): EvalAiStreamEvent | null;
/**
 * Streams a chat completion from `POST /ai/chat` using the provider's auth
 * config (cookie credentials or dynamic header resolver) and native `fetch`.
 */
export declare function streamEvalAiChat(config: EvalSvcConfig, messages: EvalAiChatMessage[], callbacks: StreamEvalAiChatCallbacks): Promise<void>;
//# sourceMappingURL=useEvalAi.d.ts.map