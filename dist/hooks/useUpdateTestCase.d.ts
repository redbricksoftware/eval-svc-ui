import { TestCaseDTO, UpdateTestCaseDTO } from '@kineticflux/shared-dto/dist/eval/test-case.dto';
export interface UpdateTestCaseMutationArgs {
    id: string;
    dto: UpdateTestCaseDTO;
}
export declare function useUpdateTestCase(): import('@tanstack/react-query').UseMutationResult<TestCaseDTO, unknown, UpdateTestCaseMutationArgs, unknown>;
//# sourceMappingURL=useUpdateTestCase.d.ts.map