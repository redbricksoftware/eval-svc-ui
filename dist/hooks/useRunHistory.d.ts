import { RunDTO } from '@kineticflux/shared-dto/dist/eval/run.dto';
export interface RunHistoryResponse {
    items: RunDTO[];
    nextCursor: string | null;
}
export declare function useRunHistory(testCaseId: string): import('@tanstack/react-query').UseInfiniteQueryResult<import('@tanstack/react-query').InfiniteData<RunHistoryResponse, unknown>, Error>;
//# sourceMappingURL=useRunHistory.d.ts.map