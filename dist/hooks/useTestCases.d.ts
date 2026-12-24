import { TestCaseDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/test-case.dto';
export interface TestCasesListArgs {
    search?: string;
    evalType?: string;
    tags?: string[];
    enabledOnly?: boolean;
    limit?: number;
    cursor?: string;
}
export interface TestCasesListResponse {
    items: TestCaseDTO[];
    nextCursor: string | null;
}
export declare function useTestCases(args?: TestCasesListArgs): import('@tanstack/react-query').UseQueryResult<TestCasesListResponse, Error>;
/** The list page by page. A refetch replaces every page, so a changed or deleted test case shows as such. */
export declare function useTestCasePages(args: Omit<TestCasesListArgs, 'cursor'>): import('@tanstack/react-query').UseInfiniteQueryResult<import('@tanstack/query-core').InfiniteData<TestCasesListResponse, unknown>, Error>;
//# sourceMappingURL=useTestCases.d.ts.map