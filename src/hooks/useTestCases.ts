import { useQuery } from '@tanstack/react-query';
import type { TestCaseDTO } from '@kineticflux/shared-dto/dist/eval/test-case.dto';
import { useEvalSvc } from '../provider/EvalSvcProvider';
import { cacheKeys } from './cacheKeys';

export interface TestCasesListArgs {
  search?: string;
  evalType?: string;
  tags?: string[];
  enabledOnly?: boolean;
  limit?: number;
  cursor?: string;
}

export interface TestCasesListResponse {
  items: TestCaseDTO[];
  nextCursor: string | null;
}

export function useTestCases(args: TestCasesListArgs = {}) {
  const { http } = useEvalSvc();
  const params: Record<string, unknown> = {};
  if (args.search) params.search = args.search;
  if (args.evalType) params.evalType = args.evalType;
  if (args.tags?.length) params.tags = args.tags.join(',');
  if (args.enabledOnly !== undefined) params.enabledOnly = args.enabledOnly;
  if (args.limit !== undefined) params.limit = args.limit;
  if (args.cursor) params.cursor = args.cursor;

  return useQuery<TestCasesListResponse>({
    queryKey: cacheKeys.testCases.list(params),
    queryFn: async () => {
      const res = await http.get<TestCasesListResponse>('/test-cases', { params });
      return res.data;
    },
  });
}
