import { describe, it, expect, vi } from 'vitest';
import { render, renderHook, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { http as mswHttp, HttpResponse } from 'msw';
import axios from 'axios';
import i18next from 'i18next';
import React from 'react';
import { server } from '../setup';
import { EvalSvcProvider } from '../../src/provider/EvalSvcProvider';
import { createHttpClient } from '../../src/provider/http';
import { useEvalSvc } from '../../src/provider/evalSvcContext';
import { EVAL_SVC_I18N_NS } from '../../src/i18n';
import type { EvalSvcContextValue } from '../../src/provider/evalSvcContext';
import type { EvalSvcConfig } from '../../src/provider/config';

function wrap(children: React.ReactNode) {
  const qc = new QueryClient();
  return (
    <QueryClientProvider client={qc}>
      <EvalSvcProvider
        config={{ baseURL: 'https://example.com/api', auth: { mode: 'cookie' } }}
        queryClient={qc}
      >
        {children}
      </EvalSvcProvider>
    </QueryClientProvider>
  );
}

describe('EvalSvcProvider', () => {
  it('exposes http client + config via useEvalSvc', () => {
    const { result } = renderHook(() => useEvalSvc(), { wrapper: ({ children }) => wrap(children) });
    expect(result.current.http).toBeDefined();
    expect(result.current.config.baseURL).toBe('https://example.com/api');
  });

  it('throws if used outside provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useEvalSvc())).toThrow(/EvalSvcProvider/);
    spy.mockRestore();
  });

  it('renders children', () => {
    const { getByText } = render(wrap(<div>kid</div>));
    expect(getByText('kid')).toBeInTheDocument();
  });

  // WEB-PERF-002 host-compat: registerEvalSvcI18n() used to run at MODULE
  // TOP LEVEL (import time), which throws on an uninitialized host i18next
  // instance (see test/i18n/moduleImportSideEffect.test.ts). The fix moves the
  // call into the component body so it fires at render time instead — every
  // mount must still register the bundle, since that's what makes rendering
  // work before the host has pre-registered it itself.
  it('registers the evalSvc i18n bundle at render, not merely at module import', () => {
    const spy = vi.spyOn(i18next, 'addResourceBundle');
    render(wrap(<div>kid</div>));
    expect(spy).toHaveBeenCalledWith('en', EVAL_SVC_I18N_NS, expect.any(Object), true, false);
    spy.mockRestore();
  });

  // MEDIUM: a module-level singleton QueryClient meant two independently-mounted
  // EvalSvcProviders shared one cache — one consumer's invalidation/data bled
  // into another's. Each provider must own its own QueryClient by default.
  it('does not share a QueryClient cache between two independent providers', () => {
    const cfg: EvalSvcConfig = { baseURL: 'https://example.com/api', auth: { mode: 'cookie' } };

    let clientA: QueryClient | null = null;
    let clientB: QueryClient | null = null;

    function Probe({ assign }: { assign: (c: QueryClient) => void }) {
      assign(useQueryClient());
      return null;
    }

    render(
      <EvalSvcProvider config={cfg}>
        <Probe assign={(c) => (clientA = c)} />
      </EvalSvcProvider>,
    );
    render(
      <EvalSvcProvider config={cfg}>
        <Probe assign={(c) => (clientB = c)} />
      </EvalSvcProvider>,
    );

    expect(clientA).not.toBeNull();
    expect(clientB).not.toBeNull();
    expect(clientA).not.toBe(clientB);
  });

  it('still honours an explicitly-provided queryClient prop', () => {
    const cfg: EvalSvcConfig = { baseURL: 'https://example.com/api', auth: { mode: 'cookie' } };
    const injected = new QueryClient();

    let seen: QueryClient | null = null;
    function Probe() {
      seen = useQueryClient();
      return null;
    }

    render(
      <EvalSvcProvider config={cfg} queryClient={injected}>
        <Probe />
      </EvalSvcProvider>,
    );
    expect(seen).toBe(injected);
  });

  it('uses the QueryClient of the host when it gets none', () => {
    const cfg: EvalSvcConfig = { baseURL: 'https://example.com/api', auth: { mode: 'cookie' } };
    const host = new QueryClient();

    let seen: QueryClient | null = null;
    function Probe() {
      seen = useQueryClient();
      return null;
    }

    render(
      <QueryClientProvider client={host}>
        <EvalSvcProvider config={cfg}>
          <Probe />
        </EvalSvcProvider>
      </QueryClientProvider>,
    );
    expect(seen).toBe(host);
  });

  // L10: the axios client reads live config via a getter. A host swapping
  // onError at the SAME baseURL/mode must take effect WITHOUT rebuilding the
  // client (http identity stays stable, but the fresh onError fires on a 5xx).
  describe('live config freshness (L10)', () => {
    const BASE = 'http://test.local/api';

    it('invokes the swapped onError on a 5xx after the config swap (same baseURL/mode)', async () => {
      server.use(
        mswHttp.get(`${BASE}/boom`, () =>
          HttpResponse.json({ message: 'kaboom' }, { status: 500 }),
        ),
      );

      const spyA = vi.fn();
      const spyB = vi.fn();

      const cfgA: EvalSvcConfig = {
        baseURL: BASE,
        auth: { mode: 'cookie' },
        onError: spyA,
      };
      const cfgB: EvalSvcConfig = {
        baseURL: BASE,
        auth: { mode: 'cookie' },
        onError: spyB,
      };

      let value: EvalSvcContextValue | null = null;
      function Probe() {
        value = useEvalSvc();
        return null;
      }

      const { rerender } = render(
        <EvalSvcProvider config={cfgA}>
          <Probe />
        </EvalSvcProvider>,
      );

      const httpBefore = value!.http;

      // First 500 → original onError (spyA) fires.
      await expect(value!.http.get('/boom')).rejects.toBeDefined();
      await waitFor(() => expect(spyA).toHaveBeenCalledTimes(1));

      // Swap to a NEW config object with a NEW onError, same baseURL/mode.
      rerender(
        <EvalSvcProvider config={cfgB}>
          <Probe />
        </EvalSvcProvider>,
      );

      // The client was NOT rebuilt — identity is stable across the swap.
      expect(value!.http).toBe(httpBefore);

      spyA.mockClear();

      // Second 500 → the SWAPPED onError (spyB) fires, and the old one does not.
      await expect(value!.http.get('/boom')).rejects.toBeDefined();
      await waitFor(() => expect(spyB).toHaveBeenCalledTimes(1));
      expect(spyA).not.toHaveBeenCalled();
    });

    it('keeps http identity stable across a config change that keeps baseURL/mode', () => {
      const cfgA: EvalSvcConfig = {
        baseURL: BASE,
        auth: { mode: 'cookie' },
        onError: vi.fn(),
      };
      const cfgB: EvalSvcConfig = {
        baseURL: BASE,
        auth: { mode: 'cookie' },
        onError: vi.fn(),
      };

      let value: EvalSvcContextValue | null = null;
      function Probe() {
        value = useEvalSvc();
        return null;
      }

      const { rerender } = render(
        <EvalSvcProvider config={cfgA}>
          <Probe />
        </EvalSvcProvider>,
      );
      const httpBefore = value!.http;

      rerender(
        <EvalSvcProvider config={cfgB}>
          <Probe />
        </EvalSvcProvider>,
      );

      // Client not rebuilt…
      expect(value!.http).toBe(httpBefore);
      // …but value.config is the fresh object (consumers see updated callbacks).
      expect(value!.config).toBe(cfgB);
    });

    it('createHttpClient calls the latest cfg.onError via its getter', async () => {
      server.use(
        mswHttp.get(`${BASE}/boom`, () =>
          HttpResponse.json({ message: 'kaboom' }, { status: 500 }),
        ),
      );

      const spyA = vi.fn();
      const spyB = vi.fn();
      let cfg: EvalSvcConfig = {
        baseURL: BASE,
        auth: { mode: 'cookie' },
        onError: spyA,
      };

      const client = createHttpClient(() => cfg);

      await expect(client.get('/boom')).rejects.toBeDefined();
      expect(spyA).toHaveBeenCalledTimes(1);
      expect(spyB).not.toHaveBeenCalled();

      // Swap the live config; the SAME client must now call spyB.
      cfg = { ...cfg, onError: spyB };
      await expect(client.get('/boom')).rejects.toBeDefined();
      expect(spyB).toHaveBeenCalledTimes(1);
      expect(spyA).toHaveBeenCalledTimes(1); // not called again
    });
  });

  // EVALUI-TEST-002: the request interceptor that stamps header-mode auth onto
  // every outgoing axios request (http.ts:26-35) — the auth-forwarding seam for
  // every non-SSE query/mutation hook — had zero coverage. EvalSvcProvider.test.tsx
  // only covered the RESPONSE interceptor and cookie mode; the SSE tests forward
  // headers through a separate code path (fetchEventSource, not this axios client).
  describe('request interceptor — header-mode auth forwarding (EVALUI-TEST-002)', () => {
    const BASE = 'http://test.local/api';

    it('forwards getHeaders() output onto the outgoing request in header mode', async () => {
      server.use(
        mswHttp.get(`${BASE}/echo`, ({ request }) =>
          HttpResponse.json({ authorization: request.headers.get('authorization') }),
        ),
      );
      const client = createHttpClient(() => ({
        baseURL: BASE,
        auth: { mode: 'header', getHeaders: () => Promise.resolve({ Authorization: 'Bearer initial-token' }) },
      }));

      const res = await client.get('/echo');
      expect(res.data.authorization).toBe('Bearer initial-token');
    });

    it('re-invokes getHeaders() on every request (fresh token, not cached)', async () => {
      server.use(
        mswHttp.get(`${BASE}/echo`, ({ request }) =>
          HttpResponse.json({ authorization: request.headers.get('authorization') }),
        ),
      );
      let calls = 0;
      const client = createHttpClient(() => ({
        baseURL: BASE,
        auth: {
          mode: 'header',
          getHeaders: () => {
            calls += 1;
            return Promise.resolve({ Authorization: `Bearer token-${calls}` });
          },
        },
      }));

      const first = await client.get('/echo');
      const second = await client.get('/echo');

      expect(calls).toBe(2);
      expect(first.data.authorization).toBe('Bearer token-1');
      // The documented "resolved fresh on EVERY request, intentionally uncached"
      // invariant — a stale-token hazard the comment explicitly guards against.
      expect(second.data.authorization).toBe('Bearer token-2');
    });

    it('sets withCredentials for cookie mode and omits it for header mode', () => {
      const cookieClient = createHttpClient(() => ({
        baseURL: BASE,
        auth: { mode: 'cookie' },
      }));
      const headerClient = createHttpClient(() => ({
        baseURL: BASE,
        auth: { mode: 'header', getHeaders: () => Promise.resolve({}) },
      }));

      expect(cookieClient.defaults.withCredentials).toBe(true);
      expect(headerClient.defaults.withCredentials).toBe(false);
    });

    it('adds no Authorization header in cookie mode', async () => {
      server.use(
        mswHttp.get(`${BASE}/echo`, ({ request }) =>
          HttpResponse.json({ authorization: request.headers.get('authorization') }),
        ),
      );
      const client = createHttpClient(() => ({
        baseURL: BASE,
        auth: { mode: 'cookie' },
      }));

      const res = await client.get('/echo');
      expect(res.data.authorization).toBeNull();
    });
  });

  // critic: an invalid config (relative or non-http baseURL, or a header-auth
  // mode missing getHeaders) used to fail lazily on the first request. Surface
  // it loudly at mount instead.
  describe('config validation at mount', () => {
    const renderWith = (config: EvalSvcConfig) =>
      render(
        <EvalSvcProvider config={config}>
          <div>ok</div>
        </EvalSvcProvider>,
      );

    it.each(['/api', '/', '/eval/api/'])('takes %s, a path of the host itself (eval-svc-ui-005-02)', (baseURL) => {
      renderWith({ baseURL, auth: { mode: 'cookie' } });
      expect(screen.getByText('ok')).toBeInTheDocument();
    });

    it.each(['api', '//other.host/api', '/\\\\other.host/api', 'http:other', 'ftp://host/api', ''])('refuses %s as baseURL', (baseURL) => {
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(() => renderWith({ baseURL, auth: { mode: 'cookie' } })).toThrow(/baseURL/i);
      spy.mockRestore();
    });

    it('throws the descriptive baseURL error (not a raw TypeError) when baseURL is missing', () => {
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
      // The most common integrator mistake: omitting baseURL entirely. Must throw
      // the descriptive "must be an absolute http(s) URL" error, not a raw
      // "Cannot read properties of undefined (reading 'startsWith')" (finding 03-F1).
      expect(() =>
        renderWith({ auth: { mode: 'cookie' } } as unknown as EvalSvcConfig),
      ).toThrow(/baseURL must be an absolute http\(s\) URL/i);
      spy.mockRestore();
    });

    it('throws the descriptive baseURL error when baseURL is a non-string', () => {
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(() =>
        renderWith({ baseURL: 123 as unknown as string, auth: { mode: 'cookie' } }),
      ).toThrow(/baseURL must be an absolute http\(s\) URL/i);
      spy.mockRestore();
    });

    it('throws on a non-http(s) baseURL', () => {
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(() =>
        renderWith({ baseURL: 'ftp://example.com', auth: { mode: 'cookie' } }),
      ).toThrow(/baseURL/i);
      spy.mockRestore();
    });

    it('throws when header auth mode is missing getHeaders', () => {
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(() =>
        renderWith({
          baseURL: 'https://example.com',
          // intentionally malformed
          auth: { mode: 'header' } as unknown as EvalSvcConfig['auth'],
        }),
      ).toThrow(/getHeaders/i);
      spy.mockRestore();
    });

    it('accepts a valid absolute https config', () => {
      expect(() =>
        renderWith({ baseURL: 'https://example.com/api', auth: { mode: 'cookie' } }),
      ).not.toThrow();
    });
  });

  // EVALUI-SEC-003: the response interceptor must scrub the injected bearer
  // header (and request body) from the error before handing it to the host's
  // onError sink, which commonly forwards to console/Sentry/Datadog.
  describe('response interceptor — credential scrubbing (EVALUI-SEC-003)', () => {
    const BASE = 'http://test.local/api';

    it('redacts the Authorization header from the error passed to onError, once', async () => {
      server.use(
        mswHttp.post(`${BASE}/boom`, () =>
          HttpResponse.json({ message: 'kaboom' }, { status: 500 }),
        ),
      );

      let received: unknown;
      const onError = vi.fn((e: unknown) => {
        received = e;
      });
      const client = createHttpClient(() => ({
        baseURL: BASE,
        auth: { mode: 'header', getHeaders: () => Promise.resolve({ Authorization: 'Bearer super-secret-token' }) },
        onError,
      }));

      await expect(client.post('/boom', { field: 'value' })).rejects.toBeDefined();

      expect(onError).toHaveBeenCalledTimes(1);
      const err = received as { config: { headers: Record<string, unknown>; data: unknown } };
      const authValue = err.config.headers.Authorization ?? err.config.headers.authorization;
      expect(authValue).toBe('[redacted]');
      expect(err.config.data).toBe('[redacted]');
      // The token never appears anywhere in the serialized error.
      expect(JSON.stringify(err)).not.toContain('super-secret-token');
      // Still a usable axios error for hosts that branch on it.
      expect(axios.isAxiosError(received)).toBe(true);
    });

    it('passes non-axios rejections through unchanged', async () => {
      let received: unknown;
      const onError = vi.fn((e: unknown) => {
        received = e;
      });
      const client = createHttpClient(() => ({
        baseURL: BASE,
        auth: { mode: 'cookie' },
        onError,
      }));
      // Force a non-axios rejection out of the request interceptor.
      client.interceptors.request.use(() => {
        throw new Error('boom-non-axios');
      });

      await expect(client.get('/whatever')).rejects.toBeDefined();
      expect(onError).toHaveBeenCalledTimes(1);
      expect(received).toBeInstanceOf(Error);
      expect((received as Error).message).toBe('boom-non-axios');
    });
  });
});
