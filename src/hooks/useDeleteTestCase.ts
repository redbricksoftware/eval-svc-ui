import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEvalSvc } from '../provider/evalSvcContext';
import { cacheKeys } from './cacheKeys';

/**
 * Permanently deletes a test case.
 *
 * @warning No confirm-delete UI is provided by this library.
 * Callers MUST present a confirmation dialog before invoking this mutation.
 * Calling `mutate` without a prior confirmation step will immediately and
 * irrecoverably delete the test case.
 */
export function useDeleteTestCase() {
  const { http } = useEvalSvc();
  const qc = useQueryClient();

  return useMutation<void, unknown, string>({
    mutationFn: async (id) => {
      await http.delete(`/test-cases/${encodeURIComponent(id)}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: cacheKeys.testCases.all });
    },
  });
}
