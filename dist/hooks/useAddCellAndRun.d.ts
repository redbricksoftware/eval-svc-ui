import { RunCellDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/run-cell.dto';
import { EvalProviderENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-provider.enum';
export interface AddCellAndRunArgs {
    runId: string;
    provider: EvalProviderENUM;
    modelId: string;
}
export declare function useAddCellAndRun(): import('@tanstack/react-query').UseMutationResult<RunCellDTO, unknown, AddCellAndRunArgs, unknown>;
//# sourceMappingURL=useAddCellAndRun.d.ts.map