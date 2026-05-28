import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import type { RunDTO } from '@kineticflux/shared-dto/eval/run.dto';
import { useEvalSvc } from '../provider/EvalSvcProvider';
import { cacheKeys } from './cacheKeys';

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
  });
}
