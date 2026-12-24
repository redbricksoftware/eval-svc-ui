import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { RunCellDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/run-cell.dto';
import { useEvalSvc } from '../provider/evalSvcContext';
import { cacheKeys } from './cacheKeys';

export interface RerunCellArgs {
  runId: string;
  cellId: string;
}

export function useRerunCell() {
  const { http } = useEvalSvc();
  const qc = useQueryClient();

  return useMutation<RunCellDTO, unknown, RerunCellArgs>({
    mutationFn: async ({ runId, cellId }) => {
      const res = await http.post<RunCellDTO>(
        `/runs/${encodeURIComponent(runId)}/cells/${encodeURIComponent(cellId)}/rerun`,
      );
      return res.data;
    },
    onSuccess: (_data, { runId }) => {
      qc.invalidateQueries({ queryKey: cacheKeys.runs.cells(runId) });
      qc.invalidateQueries({ queryKey: cacheKeys.runs.one(runId) });
    },
  });
}
