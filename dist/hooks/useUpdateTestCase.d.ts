import { TestCaseDTO, UpdateTestCaseDTO } from '@kineticflux/shared-dto/eval/test-case.dto';
type ClearableField = 'description' | 'expectedText' | 'evalPrompt';
export interface UpdateTestCaseMutationArgs {
    id: string;
    /** null clears a field; an absent field stays as it is. */
    dto: Omit<UpdateTestCaseDTO, ClearableField> & {
        [K in ClearableField]?: string | null;
    };
}
export declare function useUpdateTestCase(): import('@tanstack/react-query').UseMutationResult<TestCaseDTO, unknown, UpdateTestCaseMutationArgs, unknown>;
export {};
//# sourceMappingURL=useUpdateTestCase.d.ts.map