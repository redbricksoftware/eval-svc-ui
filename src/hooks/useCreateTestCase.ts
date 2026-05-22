import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { TestCaseDTO } from '@kineticflux/shared-dto/dist/eval/test-case.dto';
import type { CreateTestCaseDTO } from '@kineticflux/shared-dto/dist/eval/test-case.dto';
import { useEvalSvc } from '../provider/EvalSvcProvider';
import { cacheKeys } from './cacheKeys';

export function useCreateTestCase() {
  const { http } = useEvalSvc();
  const qc = useQueryClient();

  return useMutation<TestCaseDTO, unknown, CreateTestCaseDTO>({
    mutationFn: async (dto) => {
      const res = await http.post<TestCaseDTO>('/test-cases', dto);
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: cacheKeys.testCases.all });
    },
  });
}
