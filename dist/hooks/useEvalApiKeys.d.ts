export type EvalMcpRole = 'viewer' | 'operator' | 'admin';
export interface EvalApiKeyMetadataDTO {
    id: string;
    name: string;
    keyPrefix: string;
    role: EvalMcpRole;
    scopes: string[];
    lastUsedAt: string | null;
    revokedAt: string | null;
    createdAt: string;
    updatedAt: string;
}
export interface CreateEvalApiKeyDTO {
    name: string;
    role: EvalMcpRole;
    scopes?: string[];
}
export interface IssuedEvalApiKeyDTO extends EvalApiKeyMetadataDTO {
    plaintext: string;
}
export declare function useEvalApiKeys(): import('@tanstack/react-query').UseQueryResult<EvalApiKeyMetadataDTO[], Error>;
export declare function useCreateEvalApiKey(): import('@tanstack/react-query').UseMutationResult<IssuedEvalApiKeyDTO, unknown, CreateEvalApiKeyDTO, unknown>;
export declare function useRevokeEvalApiKey(): import('@tanstack/react-query').UseMutationResult<EvalApiKeyMetadataDTO, unknown, string, unknown>;
//# sourceMappingURL=useEvalApiKeys.d.ts.map