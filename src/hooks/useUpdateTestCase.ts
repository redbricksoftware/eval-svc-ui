import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { TestCaseDTO } from '@kineticflux/shared-dto/dist/eval/test-case.dto';
import type { UpdateTestCaseDTO } from '@kineticflux/shared-dto/dist/eval/test-case.dto';
import { useEvalSvc } from '../provider/EvalSvcProvider';
import { cacheKeys } from './cacheKeys';

export interface UpdateTestCaseMutationArgs {
  id: string;
  dto: UpdateTestCaseDTO;
}

export function useUpdateTestCase() {
  const { http } = useEvalSvc();
  const qc = useQueryClient();

  return useMutation<TestCaseDTO, unknown, UpdateTestCaseMutationArgs>({
    mutationFn: async ({ id, dto }) => {
      const res = await http.patch<TestCaseDTO>(`/test-cases/${id}`, dto);
      return res.data;
    },
    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: cacheKeys.testCases.all });
      qc.invalidateQueries({ queryKey: cacheKeys.testCases.one(id) });
    },
  });
}
