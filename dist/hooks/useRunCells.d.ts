import { RunCellDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/run-cell.dto';
export interface RunCellsArgs {
    status?: string;
    provider?: string;
    modelId?: string;
}
export interface RunCellsResponse {
    items: RunCellDTO[];
    nextCursor: string | null;
}
export declare function useRunCells(runId: string, args?: RunCellsArgs): import('@tanstack/react-query').UseQueryResult<RunCellsResponse, Error>;
//# sourceMappingURL=useRunCells.d.ts.map