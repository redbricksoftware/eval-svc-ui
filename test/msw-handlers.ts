import { http, HttpResponse } from 'msw';

export const baseUrl = 'http://test.local/api';

export const defaultHandlers = [
  http.get(`${baseUrl}/test-cases`, () =>
    HttpResponse.json({ items: [], nextCursor: null }),
  ),
  http.get(`${baseUrl}/catalog/models`, () =>
    HttpResponse.json({ providers: [] }),
  ),
  // Eval settings singleton — RunResultsView reads this (via useEvalSettings) to
  // caption each judge verdict with the configured judge model. A default keeps
  // views that don't care about settings green under onUnhandledRequest:'error';
  // tests that assert on the judge model override this with server.use(...).
  http.get(`${baseUrl}/settings`, () =>
    HttpResponse.json({
      judgeModelProvider: 'ANTHROPIC',
      judgeModelId: 'claude-sonnet-4-6',
      ollamaBaseUrl: null,
      hasAnthropicKey: true,
      hasOpenaiKey: false,
      hasGeminiKey: false,
      updatedAt: '2026-05-22T00:00:00Z',
    }),
  ),
];
