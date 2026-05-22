import React, { ReactNode } from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { EvalSvcProvider } from '../src/provider/EvalSvcProvider';
import { EvalSvcConfig } from '../src/provider/config';
import { MemoryRouter } from 'react-router';

export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0, staleTime: 0 },
      mutations: { retry: false },
    },
  });
}

export const TEST_CONFIG: EvalSvcConfig = {
  baseURL: 'http://test.local/api',
  auth: { mode: 'cookie' },
};

export function makeWrapper(options?: { config?: EvalSvcConfig; initialEntries?: string[]; queryClient?: QueryClient }) {
  const qc = options?.queryClient ?? makeQueryClient();
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>
      <EvalSvcProvider config={options?.config ?? TEST_CONFIG} queryClient={qc}>
        <MemoryRouter initialEntries={options?.initialEntries ?? ['/']}>
          {children}
        </MemoryRouter>
      </EvalSvcProvider>
    </QueryClientProvider>
  );
}

export function renderWithProviders(
  ui: ReactNode,
  options?: { config?: EvalSvcConfig; initialEntries?: string[] } & Omit<RenderOptions, 'wrapper'>,
) {
  const Wrapper = makeWrapper({ config: options?.config, initialEntries: options?.initialEntries });
  return render(<Wrapper>{ui}</Wrapper>, options);
}
