import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CatalogResponseDTO } from '@redbricksoftware/eval-svc-sdk/types';
import { useEvalSvc } from '../provider/evalSvcContext';
import { cacheKeys } from './cacheKeys';

export function useCatalogModels() {
  const { http } = useEvalSvc();
  return useQuery<CatalogResponseDTO>({
    queryKey: cacheKeys.catalog.models,
    queryFn: async () => {
      const res = await http.get<CatalogResponseDTO>('/catalog/models');
      return res.data;
    },
    staleTime: 30 * 1000, // 30 seconds — keep local Ollama discovery responsive
  });
}

export function useRefreshOllamaModels() {
  const { http } = useEvalSvc();
  const qc = useQueryClient();
  return useMutation<void, unknown, void>({
    mutationFn: async () => {
      await http.post('/catalog/ollama/refresh');
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: cacheKeys.catalog.models });
    },
  });
}
