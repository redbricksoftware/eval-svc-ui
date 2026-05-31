import { ReactNode } from 'react';
import { QueryClient } from '@tanstack/react-query';
import { EvalSvcConfig } from './config';
export interface EvalSvcProviderProps {
    config: EvalSvcConfig;
    queryClient?: QueryClient;
    children: ReactNode;
}
export declare function EvalSvcProvider({ config, queryClient, children }: EvalSvcProviderProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=EvalSvcProvider.d.ts.map