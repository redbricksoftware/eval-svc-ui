import { RunDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/run.dto';
export interface LatestRunsResult {
    byTestCaseId: Map<string, RunDTO>;
    isLoading: boolean;
}
export declare function useLatestRunsForTestCases(testCaseIds: string[]): LatestRunsResult;
//# sourceMappingURL=useLatestRunsForTestCases.d.ts.map