import { AxiosInstance } from 'axios';
import { EvalSvcConfig } from './config';
export interface EvalSvcContextValue {
    config: EvalSvcConfig;
    http: AxiosInstance;
}
export declare const EvalSvcContext: import('react').Context<EvalSvcContextValue | null>;
export declare function useEvalSvc(): EvalSvcContextValue;
//# sourceMappingURL=evalSvcContext.d.ts.map