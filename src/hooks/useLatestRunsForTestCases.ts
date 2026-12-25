import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';
import type { RunDTO } from '@redbricksoftware/eval-svc-sdk/types';
import { useEvalSvc } from '../provider/evalSvcContext';
import { cacheKeys } from './cacheKeys';

// Batch latest-run lookup: chunk IDs into stable batches of <= 200 (the server
// MAX_LATEST_BATCH_IDS cap) so infinite-scroll lists past 200 items never hit
// HTTP 400 and loading a new page only fetches the new chunk (O(N) vs O(P^2)).
const LATEST_RUNS_STALE_MS = 15_000;
const MAX_BATCH_IDS = 200;

export interface LatestRunsResult {
  byTestCaseId: Map<string, RunDTO>;
  isLoading: boolean;
}

export function useLatestRunsForTestCases(testCaseIds: string[]): LatestRunsResult {
  const { http } = useEvalSvc();

  const batches = useMemo(() => {
    const seen = new Set<string>();
    const unique: string[] = [];
    for (const id of testCaseIds) {
      if (!seen.has(id)) {
        seen.add(id);
        unique.push(id);
      }
    }
    const chunks: string[][] = [];
    for (let i = 0; i < unique.length; i += MAX_BATCH_IDS) {
      chunks.push(unique.slice(i, i + MAX_BATCH_IDS));
    }
    return chunks;
  }, [testCaseIds]);

  const queries = useQueries({
    queries: batches.map((ids) => {
      const sorted = [...ids].sort();
      return {
        queryKey: cacheKeys.testCases.latestRunsBatch(sorted),
        queryFn: async () => {
          const res = await http.get<RunDTO[]>('/runs/latest', {
            params: { testCaseIds: sorted.join(',') },
          });
          return res.data;
        },
        staleTime: LATEST_RUNS_STALE_MS,
        refetchOnWindowFocus: false,
      };
    }),
  });

  const dataKey = queries.map((q) => q.dataUpdatedAt).join(',');
  const byTestCaseId = useMemo(() => {
    const m = new Map<string, RunDTO>();
    for (const q of queries) {
      for (const run of q.data ?? []) m.set(run.testCaseId, run);
    }
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataKey, batches]);

  return {
    byTestCaseId,
    isLoading: queries.some((q) => q.isLoading),
  };
}
