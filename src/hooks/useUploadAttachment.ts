import { useMutation } from '@tanstack/react-query';
import type { EvalAttachmentMetadataDTO } from '@redbricksoftware/eval-svc-sdk/types';
import { useEvalSvc } from '../provider/evalSvcContext';

export function useUploadAttachment() {
  const { http } = useEvalSvc();
  return useMutation<EvalAttachmentMetadataDTO, unknown, File>({
    mutationFn: async (file) => {
      const form = new FormData();
      form.append('file', file, file.name);
      const res = await http.post<EvalAttachmentMetadataDTO>('/attachments', form);
      return res.data;
    },
  });
}
