import { useQuery } from '@tanstack/react-query';
import type { RunCellDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/run-cell.dto';
import { useEvalSvc } from '../provider/evalSvcContext';
import { cacheKeys } from './cacheKeys';

export interface RunCellsArgs {
  status?: string;
  provider?: string;
  modelId?: string;
}

export interface RunCellsResponse {
  items: RunCellDTO[];
  nextCursor: string | null;
}

export function useRunCells(runId: string, args: RunCellsArgs = {}) {
  const { http } = useEvalSvc();
  const params: Record<string, unknown> = {};
  if (args.status) params.status = args.status;
  if (args.provider) params.provider = args.provider;
  if (args.modelId) params.modelId = args.modelId;

  return useQuery<RunCellsResponse>({
    queryKey: [...cacheKeys.runs.cells(runId), params],
    queryFn: async () => {
      const res = await http.get<RunCellsResponse>(
        `/runs/${encodeURIComponent(runId)}/cells`,
        { params },
      );
      return res.data;
    },
    enabled: Boolean(runId),
  });
}
