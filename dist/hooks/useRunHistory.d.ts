import { RunDTO } from '@kineticflux/shared-dto/dist/eval/run.dto';
export interface RunHistoryArgs {
    limit?: number;
    cursor?: string;
}
export interface RunHistoryResponse {
    items: RunDTO[];
    nextCursor: string | null;
}
export declare function useRunHistory(testCaseId: string, args?: RunHistoryArgs): import('@tanstack/react-query').UseQueryResult<RunHistoryResponse, Error>;
//# sourceMappingURL=useRunHistory.d.ts.map