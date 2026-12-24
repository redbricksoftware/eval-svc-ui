import { TestCaseDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/test-case.dto';
export interface CloneTestCaseArgs {
    id: string;
    name: string;
}
export declare function useCloneTestCase(): import('@tanstack/react-query').UseMutationResult<TestCaseDTO, unknown, CloneTestCaseArgs, unknown>;
//# sourceMappingURL=useCloneTestCase.d.ts.map