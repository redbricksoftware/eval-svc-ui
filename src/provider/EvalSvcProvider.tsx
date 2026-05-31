import type { ReactNode } from 'react';
import React, { useMemo, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { EvalSvcConfig } from './config';
import { validateEvalSvcConfig } from './config';
import { createHttpClient } from './http';
import { EvalSvcContext, type EvalSvcContextValue } from './evalSvcContext';
import { registerEvalSvcI18n } from '../i18n';

// Register the evalSvc i18n namespace on the host's shared i18next instance as
// soon as this module loads. eval-svc-ui doesn't own an i18next instance
// (react-i18next is a peerDependency); it attaches its English bundle to the
// singleton the host already initialized. Idempotent + non-destructive, so the
// host can still override individual keys / add locales.
registerEvalSvcI18n();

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
