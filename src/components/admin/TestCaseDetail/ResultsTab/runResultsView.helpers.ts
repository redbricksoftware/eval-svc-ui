import { z } from 'zod';
import { EvalTypeENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-type.enum';
import type { EvalProviderENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-provider.enum';
import type { RunCellDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/run-cell.dto';

// Pure (non-component) helpers extracted from RunResultsView so that file
// exports only components (react-refresh/only-export-components). These are the
// unit-tested building blocks; import them here rather than from the component.

// run.testCaseSnapshot is typed `unknown` in shared-dto (it's a frozen JSON
// blob of the test case as it existed at run time). Validate the two fields we
// actually read at this boundary instead of an unchecked `as` cast — a
// malformed/legacy snapshot then degrades gracefully to safe defaults
// (expectedJson=null, evalType=JSON_EXACT) rather than rendering against
// arbitrary shapes. `.passthrough()`/loose so extra snapshot fields are kept
// without failing validation; unknown evalType values fall back via .catch().
// zod v4 API — peer dep requires ^4.0.0; v3 consumers will fail at module load
// because `.loose()` does not exist in zod v3 (use `.passthrough()` there).
const snapshotSchema = z
  .object({
    expectedJson: z.unknown().nullish(),
    evalType: z.enum(EvalTypeENUM).catch(EvalTypeENUM.JSON_EXACT),
  })
  .partial()
  .loose();

export interface ParsedSnapshot {
  expectedJson: unknown;
  evalType: EvalTypeENUM;
}

export function parseTestCaseSnapshot(raw: unknown): ParsedSnapshot {
  const result = snapshotSchema.safeParse(raw);
  if (!result.success) {
    return { expectedJson: null, evalType: EvalTypeENUM.JSON_EXACT };
  }
  return {
    expectedJson: result.data.expectedJson ?? null,
    evalType: result.data.evalType ?? EvalTypeENUM.JSON_EXACT,
  };
}

// Validate the `unknown` cell fields (diffSummary / judgeVerdict) at the cell
// boundary rather than trusting an `as` cast — a malformed payload then safely
// fails the parse and skips the panel instead of crashing on `.join()`. Kept in
// this non-component module (not the view files) so the views export only
// components (react-refresh/only-export-components).
export const diffSummarySchema = z.object({
  missingKeys: z.array(z.string()).default([]),
  extraKeys: z.array(z.string()).default([]),
  diffPaths: z.array(z.string()).default([]),
});

export const judgeVerdictSchema = z.object({
  equivalent: z.boolean(),
  reasoning: z.string().default(''),
  // The judge could not be asked. eval-svc then says equivalent: false, which is no verdict.
  unavailable: z.boolean().optional(),
});

interface ConfiguredModel {
  provider: EvalProviderENUM;
  modelId: string;
}

export type MergedRow =
  | { kind: 'cell'; cell: RunCellDTO }
  | { kind: 'placeholder'; provider: EvalProviderENUM; modelId: string };

/**
 * Build the union of (a) every model currently configured on the test case
 * and (b) every cell produced by the displayed run. Order:
 *   1. configured models in their declared order (placeholder if no cell yet)
 *   2. cells from the run whose model isn't in the current config (orphans
 *      from a model that was removed after the run kicked off)
 */
export function buildMergedRows(
  configuredModels: readonly ConfiguredModel[] | null,
  cells: readonly RunCellDTO[],
): MergedRow[] {
  const cellByKey = new Map<string, RunCellDTO>();
  for (const c of cells) {
    cellByKey.set(`${c.provider}::${c.modelId}`, c);
  }
  const consumed = new Set<string>();
  const rows: MergedRow[] = [];

  if (configuredModels) {
    for (const m of configuredModels) {
      const key = `${m.provider}::${m.modelId}`;
      const cell = cellByKey.get(key);
      if (cell) {
        rows.push({ kind: 'cell', cell });
        consumed.add(key);
      } else {
        rows.push({ kind: 'placeholder', provider: m.provider, modelId: m.modelId });
      }
    }
  }

  // Orphan cells: in the run but no longer configured on the test case.
  for (const c of cells) {
    const key = `${c.provider}::${c.modelId}`;
    if (consumed.has(key)) continue;
    rows.push({ kind: 'cell', cell: c });
  }

  return rows;
}
