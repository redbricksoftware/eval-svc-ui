import { UpdateTestCaseDTO } from '@kineticflux/shared-dto/dist/eval/test-case.dto';
export interface SaveAndRunArgs {
    id: string;
    dto: UpdateTestCaseDTO;
}
export interface SaveAndRunResult {
    runId: string;
}
export declare function useSaveAndRun(): import('@tanstack/react-query').UseMutationResult<SaveAndRunResult, unknown, SaveAndRunArgs, unknown>;
//# sourceMappingURL=useSaveAndRun.d.ts.map