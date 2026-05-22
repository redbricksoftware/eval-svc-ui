export const cacheKeys = {
  testCases: {
    all: ['testCases'] as const,
    list: (q: Record<string, unknown>) => ['testCases', 'list', q] as const,
    one: (id: string) => ['testCases', id] as const,
    latestRun: (id: string) => ['testCases', id, 'runs', 'latest'] as const,
    history: (id: string) => ['testCases', id, 'runs'] as const,
  },
  runs: {
    one: (id: string) => ['runs', id] as const,
    cells: (id: string) => ['runs', id, 'cells'] as const,
  },
  catalog: {
    models: ['catalog', 'models'] as const,
  },
};
