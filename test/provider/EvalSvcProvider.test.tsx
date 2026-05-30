import { describe, it, expect, vi } from 'vitest';
import { render, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import React from 'react';
import { EvalSvcProvider } from '../../src/provider/EvalSvcProvider';
import { useEvalSvc } from '../../src/provider/evalSvcContext';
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

    it('throws on a non-absolute baseURL', () => {
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(() => renderWith({ baseURL: '/api', auth: { mode: 'cookie' } })).toThrow(
        /baseURL/i,
      );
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
});
