import { CreateEvalApiKeyDTO, EvalApiKeyMetadataDTO, EvalMcpRole, IssuedEvalApiKeyDTO } from '@redbricksoftware/eval-svc-sdk/types';
export type { EvalMcpRole, EvalApiKeyMetadataDTO, CreateEvalApiKeyDTO, IssuedEvalApiKeyDTO, };
export declare function useEvalApiKeys(): import('@tanstack/react-query').UseQueryResult<EvalApiKeyMetadataDTO[], Error>;
export declare function useCreateEvalApiKey(): import('@tanstack/react-query').UseMutationResult<IssuedEvalApiKeyDTO, unknown, CreateEvalApiKeyDTO, unknown>;
export declare function useRevokeEvalApiKey(): import('@tanstack/react-query').UseMutationResult<EvalApiKeyMetadataDTO, unknown, string, unknown>;
//# sourceMappingURL=useEvalApiKeys.d.ts.map