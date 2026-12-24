import { RunDTO } from '@redbricksoftware/eval-svc-sdk/types';
export interface RunHistoryResponse {
    items: RunDTO[];
    nextCursor: string | null;
}
export declare function useRunHistory(testCaseId: string): import('@tanstack/react-query').UseInfiniteQueryResult<import('@tanstack/query-core').InfiniteData<RunHistoryResponse, unknown>, Error>;
//# sourceMappingURL=useRunHistory.d.ts.map