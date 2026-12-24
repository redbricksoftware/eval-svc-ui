import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { RunDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/run.dto';
import { useEvalSvc } from '../provider/evalSvcContext';
import { cacheKeys } from './cacheKeys';

// Batch latest-run lookup: ONE request for the whole list page instead of one
// per row (the prior N+1 that issued 20-100 parallel GETs and could exhaust
// eval-svc's connection pool at scale). The single GET /runs/latest?testCaseIds
// resolves the latest run per test case in a single DISTINCT ON query backend
// side, and react-query caches it under a key derived from the (sorted) id set.
//
// Returns a Map<testCaseId, RunDTO> so callers do an O(1) lookup per row.
// Test cases with no runs are simply absent from the map.
const LATEST_RUNS_STALE_MS = 15_000;

export interface LatestRunsResult {
  byTestCaseId: Map<string, RunDTO>;
  isLoading: boolean;
}

export function useLatestRunsForTestCases(testCaseIds: string[]): LatestRunsResult {
  const { http } = useEvalSvc();

  // Sort + dedupe so the cache key is stable regardless of row order and so two
  // pages with the same ids share one cache entry.
  const ids = [...new Set(testCaseIds)].sort();

  const query = useQuery<RunDTO[]>({
    queryKey: cacheKeys.testCases.latestRunsBatch(ids),
    queryFn: async () => {
      const res = await http.get<RunDTO[]>('/runs/latest', {
        params: { testCaseIds: ids.join(',') },
      });
      return res.data;
    },
    enabled: ids.length > 0,
    staleTime: LATEST_RUNS_STALE_MS,
    refetchOnWindowFocus: false,
  });

  const byTestCaseId = useMemo(() => {
    const m = new Map<string, RunDTO>();
    for (const run of query.data ?? []) m.set(run.testCaseId, run);
    return m;
  }, [query.data]);

  return {
    byTestCaseId,
    // No ids → nothing to load. Otherwise mirror the underlying query.
    isLoading: ids.length > 0 && query.isLoading,
  };
}
