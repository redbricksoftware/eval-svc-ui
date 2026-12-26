export const cacheKeys = {
  testCases: {
    all: ['evalSvc', 'testCases'] as const,
    list: (q: Record<string, unknown>) => ['evalSvc', 'testCases', 'list', q] as const,
    one: (id: string) => ['evalSvc', 'testCases', id] as const,
    latestRun: (id: string) => ['evalSvc', 'testCases', id, 'runs', 'latest'] as const,
    // Batch latest-run lookup for the list page (one request for all rows).
    // Nested under 'testCases' so invalidating testCases.all also refreshes it
    // after a save/run (same as the per-row latestRun key).
    latestRunsBatch: (ids: readonly string[]) =>
      ['evalSvc', 'testCases', 'runs', 'latest', 'batch', ids] as const,
    history: (id: string) => ['evalSvc', 'testCases', id, 'runs'] as const,
  },
  runs: {
    one: (id: string) => ['evalSvc', 'runs', id] as const,
    cells: (id: string) => ['evalSvc', 'runs', id, 'cells'] as const,
  },
  catalog: { models: ['evalSvc', 'catalog', 'models'] as const },
  settings: { one: ['evalSvc', 'settings'] as const },
  suites: {
    all: ['evalSvc', 'suites'] as const,
    summary: (tag: string) => ['evalSvc', 'suites', 'summary', tag] as const,
  },
  apiKeys: {
    all: ['evalSvc', 'apiKeys'] as const,
  },
  aiStatus: () => ['evalSvc', 'ai-status'] as const,
} as const;
