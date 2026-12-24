import { useInfiniteQuery } from '@tanstack/react-query';
import type { RunDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/run.dto';
import { useEvalSvc } from '../provider/evalSvcContext';
import { cacheKeys } from './cacheKeys';

export interface RunHistoryResponse {
  items: RunDTO[];
  nextCursor: string | null;
}

export function useRunHistory(testCaseId: string) {
  const { http } = useEvalSvc();

  return useInfiniteQuery({
    queryKey: cacheKeys.testCases.history(testCaseId),
    queryFn: async ({ pageParam }) => {
      const params: Record<string, unknown> = { limit: 20 };
      if (pageParam) params.cursor = pageParam;
      const res = await http.get<RunHistoryResponse>(
        `/test-cases/${encodeURIComponent(testCaseId)}/runs`,
        { params },
      );
      return res.data;
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(testCaseId),
  });
}
