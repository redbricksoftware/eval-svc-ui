import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEvalSvc } from '../provider/EvalSvcProvider';
import { cacheKeys } from './cacheKeys';

export function useDeleteTestCase() {
  const { http } = useEvalSvc();
  const qc = useQueryClient();

  return useMutation<void, unknown, string>({
    mutationFn: async (id) => {
      await http.delete(`/test-cases/${id}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: cacheKeys.testCases.all });
    },
  });
}
