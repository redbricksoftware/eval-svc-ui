import { EvalSettingsDTO, TestProviderKeyDTO, TestProviderKeyResultDTO, UpdateEvalSettingsDTO } from '@redbricksoftware/eval-svc-sdk/types';
export declare function useEvalSettings(): import('@tanstack/react-query').UseQueryResult<EvalSettingsDTO, Error>;
export declare function useUpdateEvalSettings(): import('@tanstack/react-query').UseMutationResult<EvalSettingsDTO, unknown, UpdateEvalSettingsDTO, unknown>;
export declare function useTestProviderKey(): import('@tanstack/react-query').UseMutationResult<TestProviderKeyResultDTO, unknown, TestProviderKeyDTO, unknown>;
//# sourceMappingURL=useEvalSettings.d.ts.map