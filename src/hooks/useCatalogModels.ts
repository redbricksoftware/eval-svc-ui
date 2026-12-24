import { useQuery } from '@tanstack/react-query';
import type { CatalogResponseDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/catalog.dto';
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
    staleTime: 10 * 60 * 1000, // 10 minutes — catalog is relatively stable
  });
}
