import { ReactNode } from 'react';
import { QueryClient } from '@tanstack/react-query';
import { EvalSvcConfig } from './config';
export interface EvalSvcProviderProps {
    config: EvalSvcConfig;
    /** Default: the host's client, or an own one where the host has none. */
    queryClient?: QueryClient;
    children: ReactNode;
}
export declare function EvalSvcProvider({ config, queryClient, children }: EvalSvcProviderProps): import('react').JSX.Element;
//# sourceMappingURL=EvalSvcProvider.d.ts.map