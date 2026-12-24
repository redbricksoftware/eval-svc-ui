import { RunCellDTO } from '@redbricksoftware/eval-svc-sdk/types';
export interface RerunCellArgs {
    runId: string;
    cellId: string;
}
export declare function useRerunCell(): import('@tanstack/react-query').UseMutationResult<RunCellDTO, unknown, RerunCellArgs, unknown>;
//# sourceMappingURL=useRerunCell.d.ts.map