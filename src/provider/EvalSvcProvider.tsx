import React, { createContext, useContext, useMemo, useState, ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AxiosInstance } from 'axios';
import { EvalSvcConfig, validateEvalSvcConfig } from './config';
import { createHttpClient } from './http';

interface EvalSvcContextValue {
  config: EvalSvcConfig;
  http: AxiosInstance;
}

const EvalSvcContext = createContext<EvalSvcContextValue | null>(null);

function createDefaultQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: 1, staleTime: 30_000 },
      mutations: { retry: 0 },
    },
  });
}

export interface EvalSvcProviderProps {
  config: EvalSvcConfig;
  queryClient?: QueryClient;
  children: ReactNode;
}

export function EvalSvcProvider({ config, queryClient, children }: EvalSvcProviderProps) {
  // Fail loudly at mount on a malformed config instead of lazily on first request.
  validateEvalSvcConfig(config);

  const value = useMemo<EvalSvcContextValue>(
    () => ({ config, http: createHttpClient(config) }),
    // Recreate the axios client only when baseURL/auth-mode change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [config.baseURL, config.auth.mode],
  );

  // Each provider owns its own QueryClient by default so two independently
  // mounted providers do not share (and cross-contaminate) one cache. A
  // singleton module-level client leaked one consumer's data into another's.
  const [ownQueryClient] = useState(createDefaultQueryClient);
  const qc = queryClient ?? ownQueryClient;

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
