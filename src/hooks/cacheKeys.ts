export const cacheKeys = {
  testCases: {
    all: ['evalSvc', 'testCases'] as const,
    list: (q: Record<string, unknown>) => ['evalSvc', 'testCases', 'list', q] as const,
    one: (id: string) => ['evalSvc', 'testCases', id] as const,
    latestRun: (id: string) => ['evalSvc', 'testCases', id, 'runs', 'latest'] as const,
    history: (id: string) => ['evalSvc', 'testCases', id, 'runs'] as const,
  },
  runs: {
    one: (id: string) => ['evalSvc', 'runs', id] as const,
    cells: (id: string) => ['evalSvc', 'runs', id, 'cells'] as const,
  },
  catalog: { models: ['evalSvc', 'catalog', 'models'] as const },
  settings: { one: ['evalSvc', 'settings'] as const },
} as const;
