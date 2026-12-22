import type { ReactNode } from 'react';
import { useContext, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { QueryClient, QueryClientContext, QueryClientProvider } from '@tanstack/react-query';
import type { EvalSvcConfig } from './config';
import { validateEvalSvcConfig } from './config';
import { createHttpClient } from './http';
import { EvalSvcContext, type EvalSvcContextValue } from './evalSvcContext';
import { registerEvalSvcI18n } from '../i18n';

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
  /** Default: the host's client, or an own one where the host has none. */
  queryClient?: QueryClient;
  children: ReactNode;
}

export function EvalSvcProvider({ config, queryClient, children }: EvalSvcProviderProps) {
  // Register the evalSvc i18n namespace on the host's shared i18next instance
  // during render (NOT at module import time, and NOT in a useEffect).
  // eval-svc-ui doesn't own an i18next instance (react-i18next is a
  // peerDependency); it attaches its English bundle to the singleton the host
  // already initialized. Doing this at import time crashes on a host whose
  // i18next isn't initialized yet (e.g. async i18next init — WEB-PERF-002),
  // since addResourceBundle doesn't exist pre-init. Doing it in a useEffect
  // would render children with raw translation keys for one pass before the
  // bundle lands. Rendering here is safe every mount: addResourceBundle is
  // idempotent and non-clobbering (deep=true, overwrite=false).
  registerEvalSvcI18n();

  // Fail loudly at mount on a malformed config instead of lazily on first request.
  validateEvalSvcConfig(config);

  // Keep a ref to the latest config so the axios client (stable across config
  // changes that keep baseURL/mode) reads live callbacks. Syncing in a
  // useLayoutEffect — NOT during render — satisfies react-hooks/refs (no ref
  // write in the component body); same pattern as useRunEventsSse's authRef.
  const configRef = useRef(config);
  useLayoutEffect(() => {
    configRef.current = config;
  });

  const http = useMemo(
    // The getter is invoked LAZILY by axios interceptors at request time, never
    // during render, so reading configRef.current inside it is safe. The
    // compiler-aware rule can't prove "called later", so disable it here.
    // eslint-disable-next-line react-hooks/refs
    () => createHttpClient(() => configRef.current),
    // Rebuild the client only when baseURL/auth-mode change; callbacks
    // (onError/getHeaders) are read live from the ref, so a swap at the same
    // baseURL/mode takes effect without a rebuild.
    //
    // INTENTIONAL disable, not a stale-closure hide: createHttpClient() SNAPSHOTS
    // initial.baseURL + initial.auth.mode at creation time (http.ts:12-13) to
    // bake them into the axios instance, so the memo MUST re-run when either
    // changes or a host swapping baseURL/mode would keep a client pointed at the
    // stale URL. The compiler-aware rule reports these deps as "unnecessary"
    // because the memo body only reads configRef.current (a ref), so it can't
    // see that createHttpClient consumes baseURL/mode eagerly — dropping them to
    // satisfy the rule would reintroduce that bug. Keep them; suppress the rule.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [config.baseURL, config.auth.mode],
  );

  // value.config stays current (consumers reading config.intlLocale etc. see
  // updates) while http identity is stable across baseURL/mode-preserving changes.
  const value = useMemo<EvalSvcContextValue>(() => ({ config, http }), [config, http]);

  // Never shadow the client of the host: `children` can be the whole app, which
  // would then lose the host's query defaults and its global error handling.
  // Without a host client, each provider owns one, so two independently
  // mounted providers do not share (and cross-contaminate) one cache. A
  // singleton module-level client leaked one consumer's data into another's.
  // Lazy-init so a host-supplied queryClient doesn't also spin up a throwaway.
  const hostQueryClient = useContext(QueryClientContext);
  const [ownQueryClient] = useState(() => queryClient ?? hostQueryClient ?? createDefaultQueryClient());
  const qc = queryClient ?? hostQueryClient ?? ownQueryClient;

  return (
    <QueryClientProvider client={qc}>
      <EvalSvcContext.Provider value={value}>{children}</EvalSvcContext.Provider>
    </QueryClientProvider>
  );
}
