import { TestCaseDTO } from '@kineticflux/shared-dto/dist/eval/test-case.dto';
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
//# sourceMappingURL=useTestCases.d.ts.map