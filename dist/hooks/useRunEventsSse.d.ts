/**
 * Opens an SSE stream for a run and patches the TanStack Query cache in real time.
 * - `cell.status` → updates the matching cell's status in the cells cache
 * - `cell.completed` → updates cell + increments run counters
 * - `run.completed` → updates run status + closes the stream
 * Cleanup on unmount aborts the fetch.
 */
export declare function useRunEventsSse(runId: string | null | undefined): void;
//# sourceMappingURL=useRunEventsSse.d.ts.map