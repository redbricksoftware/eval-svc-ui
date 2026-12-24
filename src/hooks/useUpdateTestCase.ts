import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { TestCaseDTO, UpdateTestCaseDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/test-case.dto';
import { useEvalSvc } from '../provider/evalSvcContext';
import { cacheKeys } from './cacheKeys';

type ClearableField = 'description' | 'expectedText' | 'evalPrompt';

export interface UpdateTestCaseMutationArgs {
  id: string;
  /** null clears a field; an absent field stays as it is. */
  dto: Omit<UpdateTestCaseDTO, ClearableField> & { [K in ClearableField]?: string | null };
}

export function useUpdateTestCase() {
  const { http } = useEvalSvc();
  const qc = useQueryClient();

  return useMutation<TestCaseDTO, unknown, UpdateTestCaseMutationArgs>({
    mutationFn: async ({ id, dto }) => {
      const res = await http.patch<TestCaseDTO>(
        `/test-cases/${encodeURIComponent(id)}`,
        dto,
      );
      return res.data;
    },
    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: cacheKeys.testCases.all });
      qc.invalidateQueries({ queryKey: cacheKeys.testCases.one(id) });
    },
  });
}
