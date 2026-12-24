import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import type { RunDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/run.dto';
import { useEvalSvc } from '../provider/evalSvcContext';
import { cacheKeys } from './cacheKeys';

// Single latest-run lookup for ONE test case (used by the detail page +
// RunResultsView). The list page uses the batch useLatestRunsForTestCases
// instead, so the old per-row N+1 this comment used to describe no longer
// exists. Short staleTime + no focus-refetch caps refetch churn; explicit
// invalidation (useRerunRun) picks up new runs.
const LATEST_RUN_STALE_MS = 15_000;

export function useLatestRunForTestCase(testCaseId: string) {
  const { http } = useEvalSvc();
  return useQuery<RunDTO | null>({
    queryKey: cacheKeys.testCases.latestRun(testCaseId),
    queryFn: async () => {
      try {
        const res = await http.get<RunDTO>(
          `/test-cases/${encodeURIComponent(testCaseId)}/runs/latest`,
        );
        return res.data;
      } catch (err: unknown) {
        // axios.isAxiosError (not `instanceof`): axios is a peerDep, so the
        // host app's axios may throw an error from a different realm.
        if (axios.isAxiosError(err) && err.response?.status === 404) return null;
        throw err;
      }
    },
    enabled: Boolean(testCaseId),
    staleTime: LATEST_RUN_STALE_MS,
    refetchOnWindowFocus: false,
  });
}
