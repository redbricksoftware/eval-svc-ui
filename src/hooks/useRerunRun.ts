import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEvalSvc } from '../provider/EvalSvcProvider';
import { cacheKeys } from './cacheKeys';

export interface RerunRunArgs {
  testCaseId: string;
}

export interface RerunRunResult {
  runId: string;
}

export function useRerunRun() {
  const { http } = useEvalSvc();
  const qc = useQueryClient();

  return useMutation<RerunRunResult, unknown, RerunRunArgs>({
    mutationFn: async ({ testCaseId }) => {
      const res = await http.post<RerunRunResult>(`/test-cases/${testCaseId}/run`);
      return res.data;
    },
    onSuccess: (_data, { testCaseId }) => {
      qc.invalidateQueries({ queryKey: cacheKeys.testCases.latestRun(testCaseId) });
      qc.invalidateQueries({ queryKey: cacheKeys.testCases.history(testCaseId) });
      // Mirror useSaveAndRun: refresh the test-cases list so its LastResultBadge
      // reflects the new run instead of stale per-row data.
      qc.invalidateQueries({ queryKey: cacheKeys.testCases.all });
    },
  });
}
