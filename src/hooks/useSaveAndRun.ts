import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { UpdateTestCaseDTO } from '@kineticflux/shared-dto/dist/eval/test-case.dto';
import { useEvalSvc } from '../provider/EvalSvcProvider';
import { cacheKeys } from './cacheKeys';

export interface SaveAndRunArgs {
  id: string;
  dto: UpdateTestCaseDTO;
}

export interface SaveAndRunResult {
  runId: string;
}

export function useSaveAndRun() {
  const { http } = useEvalSvc();
  const qc = useQueryClient();

  return useMutation<SaveAndRunResult, unknown, SaveAndRunArgs>({
    mutationFn: async ({ id, dto }) => {
      await http.patch(`/test-cases/${id}`, dto);
      const runRes = await http.post<SaveAndRunResult>(`/test-cases/${id}/run`);
      return runRes.data;
    },
    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: cacheKeys.testCases.one(id) });
      qc.invalidateQueries({ queryKey: cacheKeys.testCases.latestRun(id) });
      qc.invalidateQueries({ queryKey: cacheKeys.testCases.all });
    },
  });
}
