import { RunCellDTO, EvalProviderENUM } from '@redbricksoftware/eval-svc-sdk/types';
export interface AddCellAndRunArgs {
    runId: string;
    provider: EvalProviderENUM;
    modelId: string;
}
export declare function useAddCellAndRun(): import('@tanstack/react-query').UseMutationResult<RunCellDTO, unknown, AddCellAndRunArgs, unknown>;
//# sourceMappingURL=useAddCellAndRun.d.ts.map