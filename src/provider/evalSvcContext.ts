import { createContext, useContext } from 'react';
import type { AxiosInstance } from 'axios';
import type { EvalSvcConfig } from './config';

export interface EvalSvcContextValue {
  config: EvalSvcConfig;
  http: AxiosInstance;
}

export const EvalSvcContext = createContext<EvalSvcContextValue | null>(null);

export function useEvalSvc(): EvalSvcContextValue {
  const ctx = useContext(EvalSvcContext);
  if (!ctx) {
    throw new Error('useEvalSvc must be used inside <EvalSvcProvider>');
  }
  return ctx;
}
