import { useQuery } from '@tanstack/react-query';
import type { SuiteSummaryDTO } from '@redbricksoftware/eval-svc-sdk/types';
import { useEvalSvc } from '../provider/evalSvcContext';
import { cacheKeys } from './cacheKeys';

export function useSuiteSummary(tag: string) {
  const { http } = useEvalSvc();
  const trimmed = tag.trim();

  return useQuery<SuiteSummaryDTO>({
    queryKey: cacheKeys.suites.summary(trimmed),
    queryFn: async () => {
      const res = await http.get<SuiteSummaryDTO>('/suites/summary', {
        params: { tag: trimmed },
      });
      return res.data;
    },
    enabled: trimmed.length > 0,
  });
}
