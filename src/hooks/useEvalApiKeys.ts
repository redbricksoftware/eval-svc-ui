import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateEvalApiKeyDTO,
  EvalApiKeyMetadataDTO,
  EvalMcpRole,
  IssuedEvalApiKeyDTO,
} from '@redbricksoftware/eval-svc-sdk/types';
import { useEvalSvc } from '../provider/evalSvcContext';
import { cacheKeys } from './cacheKeys';

export type {
  EvalMcpRole,
  EvalApiKeyMetadataDTO,
  CreateEvalApiKeyDTO,
  IssuedEvalApiKeyDTO,
};

export function useEvalApiKeys() {
  const { http } = useEvalSvc();
  return useQuery<EvalApiKeyMetadataDTO[]>({
    queryKey: cacheKeys.apiKeys.all,
    queryFn: async () => {
      const res = await http.get<EvalApiKeyMetadataDTO[]>('/api-keys');
      return res.data;
    },
  });
}

export function useCreateEvalApiKey() {
  const { http } = useEvalSvc();
  const qc = useQueryClient();
  return useMutation<IssuedEvalApiKeyDTO, unknown, CreateEvalApiKeyDTO>({
    mutationFn: async (dto) => {
      const res = await http.post<IssuedEvalApiKeyDTO>('/api-keys', dto);
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: cacheKeys.apiKeys.all });
    },
  });
}

export function useRevokeEvalApiKey() {
  const { http } = useEvalSvc();
  const qc = useQueryClient();
  return useMutation<EvalApiKeyMetadataDTO, unknown, string>({
    mutationFn: async (id) => {
      const res = await http.delete<EvalApiKeyMetadataDTO>(
        `/api-keys/${encodeURIComponent(id)}`,
      );
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: cacheKeys.apiKeys.all });
    },
  });
}
