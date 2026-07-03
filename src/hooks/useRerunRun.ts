import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEvalSvc } from '../provider/evalSvcContext';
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
      const res = await http.post<RerunRunResult>(
        `/test-cases/${encodeURIComponent(testCaseId)}/run`,
      );
      return res.data;
    },
    onSuccess: (_data, { testCaseId }) => {
      qc.invalidateQueries({ queryKey: cacheKeys.testCases.latestRun(testCaseId) });
      qc.invalidateQueries({ queryKey: cacheKeys.testCases.history(testCaseId) });
      // Refresh the test-cases list so its LastResultBadge reflects the new run
      // instead of stale per-row data.
      qc.invalidateQueries({ queryKey: cacheKeys.testCases.all });
      // Explicit invalidation for the latestRunsBatch key used by the list page.
      // testCases.all IS a prefix of the batch key so TanStack Query's default
      // exact:false cascade would normally cover it, but we add this explicit
      // call so the guarantee does not silently depend on the key hierarchy.
      qc.invalidateQueries({
        queryKey: ['evalSvc', 'testCases', 'runs', 'latest', 'batch'],
      });
    },
  });
}
