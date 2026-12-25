import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { RotateWebhookTokenResponseDTO } from '@redbricksoftware/eval-svc-sdk/types';
import { useEvalSvc } from '../provider/evalSvcContext';
import { cacheKeys } from './cacheKeys';

export function useRotateWebhookToken() {
  const { http } = useEvalSvc();
  const qc = useQueryClient();
  return useMutation<RotateWebhookTokenResponseDTO, unknown, string>({
    mutationFn: async (testCaseId) => {
      const res = await http.post<RotateWebhookTokenResponseDTO>(
        `/test-cases/${encodeURIComponent(testCaseId)}/webhook-token/rotate`,
      );
      return res.data;
    },
    onSuccess: (_data, testCaseId) => {
      void qc.invalidateQueries({ queryKey: cacheKeys.testCases.one(testCaseId) });
      void qc.invalidateQueries({ queryKey: cacheKeys.testCases.all });
    },
  });
}

export function useRevokeWebhookToken() {
  const { http } = useEvalSvc();
  const qc = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: async (testCaseId) => {
      await http.delete(`/test-cases/${encodeURIComponent(testCaseId)}/webhook-token`);
    },
    onSuccess: (_data, testCaseId) => {
      void qc.invalidateQueries({ queryKey: cacheKeys.testCases.one(testCaseId) });
      void qc.invalidateQueries({ queryKey: cacheKeys.testCases.all });
    },
  });
}
