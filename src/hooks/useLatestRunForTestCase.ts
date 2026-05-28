import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import type { RunDTO } from '@kineticflux/shared-dto/eval/run.dto';
import { useEvalSvc } from '../provider/EvalSvcProvider';
import { cacheKeys } from './cacheKeys';

// Each list row mounts its own copy of this query, so a 20-row page issues 20
// parallel GETs. react-query dedupes by key (the stable latestRun(testCaseId)
// key) so they don't re-fire per render, but window-focus / mount churn would
// otherwise re-stampede all 20. A short staleTime + disabled focus refetch caps
// that amplification while still picking up new runs via explicit invalidation
// (useSaveAndRun / useRerunRun invalidate testCases.all).
//
// The ideal fix is a batch endpoint (`/test-cases/runs/latest?ids=...`) or
// embedding lastRun in the list DTO; both require an eval-svc / shared-dto
// change and are tracked as a follow-up. This hook stays the single source of
// per-test-case latest-run state.
const LATEST_RUN_STALE_MS = 15_000;

export function useLatestRunForTestCase(testCaseId: string) {
  const { http } = useEvalSvc();
  return useQuery<RunDTO | null>({
    queryKey: cacheKeys.testCases.latestRun(testCaseId),
    queryFn: async () => {
      try {
        const res = await http.get<RunDTO>(`/test-cases/${testCaseId}/runs/latest`);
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
