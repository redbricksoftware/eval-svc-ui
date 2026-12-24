import { useQuery } from '@tanstack/react-query';
import type { TestCaseDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/test-case.dto';
import { useEvalSvc } from '../provider/evalSvcContext';
import { cacheKeys } from './cacheKeys';

export function useTestCase(id: string) {
  const { http } = useEvalSvc();
  return useQuery<TestCaseDTO>({
    queryKey: cacheKeys.testCases.one(id),
    queryFn: async () => {
      const res = await http.get<TestCaseDTO>(
        `/test-cases/${encodeURIComponent(id)}`,
      );
      return res.data;
    },
    enabled: Boolean(id),
  });
}
