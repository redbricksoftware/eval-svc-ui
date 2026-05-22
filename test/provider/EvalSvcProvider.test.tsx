import { describe, it, expect, vi } from 'vitest';
import { render, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { EvalSvcProvider, useEvalSvc } from '../../src/provider/EvalSvcProvider';

function wrap(children: React.ReactNode) {
  const qc = new QueryClient();
  return (
    <QueryClientProvider client={qc}>
      <EvalSvcProvider config={{ baseUrl: '/api', auth: { mode: 'cookie' } }} queryClient={qc}>
        {children}
      </EvalSvcProvider>
    </QueryClientProvider>
  );
}

describe('EvalSvcProvider', () => {
  it('exposes http client + config via useEvalSvc', () => {
    const { result } = renderHook(() => useEvalSvc(), { wrapper: ({ children }) => wrap(children) });
    expect(result.current.http).toBeDefined();
    expect(result.current.config.baseUrl).toBe('/api');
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
});
