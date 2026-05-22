import { useQuery } from '@tanstack/react-query';
import type { RunDTO } from '@kineticflux/shared-dto/dist/eval/run.dto';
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
        const status = (err as { response?: { status?: number } })?.response?.status;
        if (status === 404) return null;
        throw err;
      }
    },
    enabled: Boolean(testCaseId),
  });
}
