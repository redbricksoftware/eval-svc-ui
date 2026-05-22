import { useQuery } from '@tanstack/react-query';
import type { RunDTO } from '@kineticflux/shared-dto/dist/eval/run.dto';
import { useEvalSvc } from '../provider/EvalSvcProvider';
import { cacheKeys } from './cacheKeys';

export function useRun(id: string) {
  const { http } = useEvalSvc();
  return useQuery<RunDTO>({
    queryKey: cacheKeys.runs.one(id),
    queryFn: async () => {
      const res = await http.get<RunDTO>(`/runs/${id}`);
      return res.data;
    },
    enabled: Boolean(id),
  });
}
