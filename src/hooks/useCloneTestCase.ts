import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { TestCaseDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/test-case.dto';
import { useEvalSvc } from '../provider/evalSvcContext';
import { cacheKeys } from './cacheKeys';

export interface CloneTestCaseArgs {
  id: string;
  name: string;
}

export function useCloneTestCase() {
  const { http } = useEvalSvc();
  const qc = useQueryClient();

  return useMutation<TestCaseDTO, unknown, CloneTestCaseArgs>({
    mutationFn: async ({ id, name }) => {
      const res = await http.post<TestCaseDTO>(
        `/test-cases/${encodeURIComponent(id)}/clone`,
        { name },
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: cacheKeys.testCases.all });
    },
  });
}
