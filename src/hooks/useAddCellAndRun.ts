import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { RunCellDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/run-cell.dto';
import type { EvalProviderENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-provider.enum';
import { useEvalSvc } from '../provider/evalSvcContext';
import { cacheKeys } from './cacheKeys';

export interface AddCellAndRunArgs {
  runId: string;
  provider: EvalProviderENUM;
  modelId: string;
}

export function useAddCellAndRun() {
  const { http } = useEvalSvc();
  const qc = useQueryClient();

  return useMutation<RunCellDTO, unknown, AddCellAndRunArgs>({
    mutationFn: async ({ runId, provider, modelId }) => {
      const res = await http.post<RunCellDTO>(`/runs/${encodeURIComponent(runId)}/cells`, {
        provider,
        modelId,
      });
      return res.data;
    },
    onSuccess: (_data, { runId }) => {
      qc.invalidateQueries({ queryKey: cacheKeys.runs.cells(runId) });
      qc.invalidateQueries({ queryKey: cacheKeys.runs.one(runId) });
    },
  });
}
