import { useQuery } from '@tanstack/react-query';
import type { RunDTO } from '@redbricksoftware/eval-svc-sdk/types';
import { useEvalSvc } from '../provider/evalSvcContext';
import { cacheKeys } from './cacheKeys';

export function useRun(id: string) {
  const { http } = useEvalSvc();
  return useQuery<RunDTO>({
    queryKey: cacheKeys.runs.one(id),
    queryFn: async () => {
      const res = await http.get<RunDTO>(`/runs/${encodeURIComponent(id)}`);
      return res.data;
    },
    enabled: Boolean(id),
  });
}
