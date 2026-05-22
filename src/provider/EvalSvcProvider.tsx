import React, { createContext, useContext, useMemo, ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AxiosInstance } from 'axios';
import { EvalSvcConfig } from './config';
import { createHttpClient } from './http';

interface EvalSvcContextValue {
  config: EvalSvcConfig;
  http: AxiosInstance;
}

const EvalSvcContext = createContext<EvalSvcContextValue | null>(null);

const defaultQueryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
    mutations: { retry: 0 },
  },
});

export interface EvalSvcProviderProps {
  config: EvalSvcConfig;
  queryClient?: QueryClient;
  children: ReactNode;
}

export function EvalSvcProvider({ config, queryClient, children }: EvalSvcProviderProps) {
  const value = useMemo<EvalSvcContextValue>(
    () => ({ config, http: createHttpClient(config) }),
    // Recreate the axios client only when baseURL/auth-mode change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [config.baseURL, config.auth.mode],
  );

  const qc = queryClient ?? defaultQueryClient;

  return (
    <QueryClientProvider client={qc}>
      <EvalSvcContext.Provider value={value}>{children}</EvalSvcContext.Provider>
    </QueryClientProvider>
  );
}

export function useEvalSvc(): EvalSvcContextValue {
  const ctx = useContext(EvalSvcContext);
  if (!ctx) {
    throw new Error('useEvalSvc must be used inside <EvalSvcProvider>');
  }
  return ctx;
}
