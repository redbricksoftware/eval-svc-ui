import { RunCellDTO } from '@kineticflux/shared-dto/eval/run-cell.dto';
import { EvalProviderENUM } from '@kineticflux/shared-dto/enums/eval-provider.enum';
export interface AddCellAndRunArgs {
    runId: string;
    provider: EvalProviderENUM;
    modelId: string;
}
export declare function useAddCellAndRun(): import('@tanstack/react-query').UseMutationResult<RunCellDTO, unknown, AddCellAndRunArgs, unknown>;
//# sourceMappingURL=useAddCellAndRun.d.ts.map