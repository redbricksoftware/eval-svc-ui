import { useQuery } from '@tanstack/react-query';
import type { RunDTO } from '@kineticflux/shared-dto/dist/eval/run.dto';
import { useEvalSvc } from '../provider/EvalSvcProvider';
import { cacheKeys } from './cacheKeys';

export interface RunHistoryArgs {
  limit?: number;
  cursor?: string;
}

export interface RunHistoryResponse {
  items: RunDTO[];
  nextCursor: string | null;
}

export function useRunHistory(testCaseId: string, args: RunHistoryArgs = {}) {
  const { http } = useEvalSvc();
  const params: Record<string, unknown> = {};
  if (args.limit !== undefined) params.limit = args.limit;
  if (args.cursor) params.cursor = args.cursor;

  return useQuery<RunHistoryResponse>({
    queryKey: [...cacheKeys.testCases.history(testCaseId), params],
    queryFn: async () => {
      const res = await http.get<RunHistoryResponse>(`/test-cases/${testCaseId}/runs`, { params });
      return res.data;
    },
    enabled: Boolean(testCaseId),
  });
}
