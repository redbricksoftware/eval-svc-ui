import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import type { TestCaseDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/test-case.dto';
import { useEvalSvc } from '../provider/evalSvcContext';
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

function toParams(args: TestCasesListArgs): Record<string, unknown> {
  const params: Record<string, unknown> = {};
  if (args.search) params.search = args.search;
  if (args.evalType) params.evalType = args.evalType;
  if (args.tags?.length) params.tags = args.tags.join(',');
  if (args.enabledOnly !== undefined) params.enabledOnly = args.enabledOnly;
  if (args.limit !== undefined) params.limit = args.limit;
  if (args.cursor) params.cursor = args.cursor;
  return params;
}

export function useTestCases(args: TestCasesListArgs = {}) {
  const { http } = useEvalSvc();
  const params = toParams(args);

  return useQuery<TestCasesListResponse>({
    queryKey: cacheKeys.testCases.list(params),
    queryFn: async () => {
      const res = await http.get<TestCasesListResponse>('/test-cases', { params });
      return res.data;
    },
  });
}

/** The list page by page. A refetch replaces every page, so a changed or deleted test case shows as such. */
export function useTestCasePages(args: Omit<TestCasesListArgs, 'cursor'>) {
  const { http } = useEvalSvc();
  const params = toParams(args);

  return useInfiniteQuery({
    queryKey: [...cacheKeys.testCases.list(params), 'pages'],
    queryFn: async ({ pageParam }) => {
      const res = await http.get<TestCasesListResponse>('/test-cases', { params: pageParam ? { ...params, cursor: pageParam } : params });
      return res.data;
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
}
