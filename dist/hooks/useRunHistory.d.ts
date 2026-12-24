import { RunDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/run.dto';
export interface RunHistoryResponse {
    items: RunDTO[];
    nextCursor: string | null;
}
export declare function useRunHistory(testCaseId: string): import('@tanstack/react-query').UseInfiniteQueryResult<import('@tanstack/query-core').InfiniteData<RunHistoryResponse, unknown>, Error>;
//# sourceMappingURL=useRunHistory.d.ts.map