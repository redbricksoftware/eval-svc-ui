import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  EvalSettingsDTO,
  UpdateEvalSettingsDTO,
} from '@redbricksoftware/eval-svc-shared-dto/eval/eval-settings.dto';
import { useEvalSvc } from '../provider/evalSvcContext';
import { cacheKeys } from './cacheKeys';

export function useEvalSettings() {
  const { http } = useEvalSvc();
  return useQuery<EvalSettingsDTO>({
    queryKey: cacheKeys.settings.one,
    queryFn: async () => {
      const res = await http.get<EvalSettingsDTO>('/settings');
      return res.data;
    },
  });
}

export function useUpdateEvalSettings() {
  const { http } = useEvalSvc();
  const qc = useQueryClient();
  return useMutation<EvalSettingsDTO, unknown, UpdateEvalSettingsDTO>({
    mutationFn: async (patch) => {
      const res = await http.patch<EvalSettingsDTO>('/settings', patch);
      return res.data;
    },
    onSuccess: (data) => {
      qc.setQueryData(cacheKeys.settings.one, data);
      // Which providers have a key, and the models of Ollama, come from these settings.
      void qc.invalidateQueries({ queryKey: cacheKeys.catalog.models });
    },
  });
}
