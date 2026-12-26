import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  streamEvalAiChat,
  useEvalAiStatus,
  type EvalAiChatMessage,
  type EvalAiToolCall,
} from '../../../hooks/useEvalAi';
import { useEvalSvc } from '../../../provider/evalSvcContext';
import { EVAL_SVC_I18N_NS } from '../../../i18n';

export interface EvalAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
}

interface DrawerMessage extends EvalAiChatMessage {
  id: string;
  toolCalls?: EvalAiToolCall[];
}

function mergeToolCall(
  existing: EvalAiToolCall[] | undefined,
  incoming: EvalAiToolCall,
): EvalAiToolCall[] {
  const list = existing ? [...existing] : [];
  const idx = list.findIndex((tc) => tc.toolCallId === incoming.toolCallId);
  if (idx === -1) {
    list.push(incoming);
  } else {
    list[idx] = {
      ...list[idx],
      toolName: incoming.toolName || list[idx].toolName,
      state: incoming.state,
    };
  }
  return list;
}

function isAbortError(err: unknown): boolean {
  return err instanceof Error && err.name === 'AbortError';
}

export function EvalAssistantDrawer({ open, onClose }: EvalAssistantDrawerProps) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  const { config } = useEvalSvc();
  const status = useEvalAiStatus();

  const [messages, setMessages] = useState<DrawerMessage[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const nextIdRef = useRef(0);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        abortRef.current?.abort();
        abortRef.current = null;
        setStreaming(false);
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    messagesEndRef.current?.scrollIntoView?.({ behavior: 'smooth' });
  }, [open, messages]);

  if (!open) {
    return null;
  }

  const enabled = Boolean(status.data?.enabled);
  const subtitle = status.data
    ? `${status.data.provider} / ${status.data.model}`
    : null;

  function abortActiveStream() {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setStreaming(false);
  }

  function handleClose() {
    abortActiveStream();
    onClose();
  }

  function handleClear() {
    abortActiveStream();
    setMessages([]);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || streaming || !enabled) return;

    const userId = `m-${++nextIdRef.current}`;
    const assistantId = `m-${++nextIdRef.current}`;
    const userMsg: DrawerMessage = { id: userId, role: 'user', content: trimmed };
    const assistantMsg: DrawerMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      toolCalls: [],
    };
    const history: EvalAiChatMessage[] = [
      ...messages.map((m) => ({ role: m.role, content: m.content })),
      { role: 'user', content: trimmed },
    ];

    setInput('');
    setError(null);
    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setStreaming(true);

    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      await streamEvalAiChat(config, history, {
        signal: ctrl.signal,
        onTextDelta: (delta) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, content: m.content + delta } : m,
            ),
          );
        },
        onToolCall: (toolCall) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, toolCalls: mergeToolCall(m.toolCalls, toolCall) }
                : m,
            ),
          );
        },
        onError: (errorText) => {
          setError(errorText || t('copilot.errorFallback'));
        },
      });
    } catch (err) {
      if (!isAbortError(err)) {
        setError(
          err instanceof Error && err.message
            ? err.message
            : t('copilot.errorFallback'),
        );
      }
    } finally {
      if (abortRef.current === ctrl) {
        abortRef.current = null;
        setStreaming(false);
      }
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/25"
        aria-hidden="true"
        onClick={handleClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t('copilot.title')}
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-gray-200 bg-white shadow-xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-gray-200 px-4 py-3">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-gray-900">
              {t('copilot.title')}
            </h2>
            {subtitle && (
              <p className="truncate font-mono text-xs text-gray-500">
                {subtitle}
              </p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleClear}
              className="h-8 cursor-pointer rounded-md border border-gray-300 bg-white px-2.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
            >
              {t('copilot.clear')}
            </button>
            <button
              type="button"
              onClick={handleClose}
              aria-label={t('copilot.closeAria')}
              className="h-8 cursor-pointer rounded-md border border-gray-300 bg-white px-2.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
            >
              {t('copilot.close')}
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3" data-testid="copilot-messages">
          {status.isLoading && (
            <p className="text-xs text-gray-500">{t('copilot.statusLoading')}</p>
          )}

          {status.isError && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700"
            >
              {t('copilot.statusError')}
            </div>
          )}

          {status.data && !status.data.enabled && (
            <div
              role="status"
              className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900"
            >
              {t('copilot.unconfigured')}
            </div>
          )}

          {messages.length === 0 && enabled && (
            <p className="text-xs text-gray-500">{t('copilot.emptyHint')}</p>
          )}

          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                {!isUser && msg.toolCalls && msg.toolCalls.length > 0 && (
                  <div className="mb-1.5 flex flex-wrap gap-1.5">
                    {msg.toolCalls.map((tc) => (
                      <span
                        key={tc.toolCallId}
                        data-state={tc.state}
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11px] font-medium ${
                          tc.state === 'done'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-blue-50 text-blue-700 border border-blue-200'
                        }`}
                      >
                        <span>{tc.toolName || tc.toolCallId}</span>
                        <span className="font-sans text-[10px] opacity-80">
                          {tc.state === 'done'
                            ? t('copilot.toolDone')
                            : t('copilot.toolRunning')}
                        </span>
                      </span>
                    ))}
                  </div>
                )}
                <div
                  className={`max-w-[85%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm ${
                    isUser
                      ? 'bg-blue-600 text-white'
                      : 'border border-gray-200 bg-gray-50 text-gray-900'
                  }`}
                >
                  {msg.content || (!isUser && streaming ? t('copilot.thinking') : '')}
                </div>
              </div>
            );
          })}

          {error && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700"
            >
              {error}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="border-t border-gray-200 bg-white p-3"
        >
          <div className="flex items-center gap-2">
            <input
              type="text"
              aria-label={t('copilot.inputLabel')}
              placeholder={t('copilot.inputPlaceholder')}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={!enabled}
              className="h-9 flex-1 rounded-md border border-gray-300 px-3 text-sm disabled:bg-gray-100 disabled:text-gray-500"
            />
            {streaming ? (
              <button
                type="button"
                onClick={abortActiveStream}
                className="h-9 shrink-0 cursor-pointer rounded-md border border-red-300 bg-white px-3 text-sm font-medium text-red-700 hover:bg-red-50"
              >
                {t('copilot.stop')}
              </button>
            ) : (
              <button
                type="submit"
                disabled={!enabled || !input.trim()}
                className="h-9 shrink-0 cursor-pointer rounded-md bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {t('copilot.send')}
              </button>
            )}
          </div>
        </form>
      </aside>
    </div>
  );
}
