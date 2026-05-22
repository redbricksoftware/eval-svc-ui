import { ReactNode } from 'react';
import { QueryClient } from '@tanstack/react-query';
import { AxiosInstance } from 'axios';
import { EvalSvcConfig } from './config';
interface EvalSvcContextValue {
    config: EvalSvcConfig;
    http: AxiosInstance;
}
export interface EvalSvcProviderProps {
    config: EvalSvcConfig;
    queryClient?: QueryClient;
    children: ReactNode;
}
export declare function EvalSvcProvider({ config, queryClient, children }: EvalSvcProviderProps): import("react/jsx-runtime").JSX.Element;
export declare function useEvalSvc(): EvalSvcContextValue;
export {};
//# sourceMappingURL=EvalSvcProvider.d.ts.map