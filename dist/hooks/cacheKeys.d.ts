export declare const cacheKeys: {
    readonly testCases: {
        readonly all: readonly ["evalSvc", "testCases"];
        readonly list: (q: Record<string, unknown>) => readonly ["evalSvc", "testCases", "list", Record<string, unknown>];
        readonly one: (id: string) => readonly ["evalSvc", "testCases", string];
        readonly latestRun: (id: string) => readonly ["evalSvc", "testCases", string, "runs", "latest"];
        readonly latestRunsBatch: (ids: readonly string[]) => readonly ["evalSvc", "testCases", "runs", "latest", "batch", readonly string[]];
        readonly history: (id: string) => readonly ["evalSvc", "testCases", string, "runs"];
    };
    readonly runs: {
        readonly one: (id: string) => readonly ["evalSvc", "runs", string];
        readonly cells: (id: string) => readonly ["evalSvc", "runs", string, "cells"];
    };
    readonly catalog: {
        readonly models: readonly ["evalSvc", "catalog", "models"];
    };
    readonly settings: {
        readonly one: readonly ["evalSvc", "settings"];
    };
    readonly suites: {
        readonly all: readonly ["evalSvc", "suites"];
        readonly summary: (tag: string) => readonly ["evalSvc", "suites", "summary", string];
    };
    readonly apiKeys: {
        readonly all: readonly ["evalSvc", "apiKeys"];
    };
    readonly aiStatus: () => readonly ["evalSvc", "ai-status"];
};
//# sourceMappingURL=cacheKeys.d.ts.map