/**
 * Opens an SSE stream for a run and patches the TanStack Query cache in real time.
 * - `cell.status` → updates the matching cell's status in the cells cache
 * - `cell.completed` → updates cell + increments run counters
 * - `run.completed` → updates run status + closes the stream
 * Cleanup on unmount aborts the fetch.
 *
 * Pass `enabled=false` once the run reaches a terminal status. When it flips back
 * to true (e.g. a per-cell rerun resets the run to RUNNING), the effect re-fires
 * and opens a fresh SSE connection — the server closes the prior stream on
 * `run.completed` so a new subscribe is required to resume live updates.
 */
export declare function useRunEventsSse(runId: string | null | undefined, enabled?: boolean): void;
//# sourceMappingURL=useRunEventsSse.d.ts.map