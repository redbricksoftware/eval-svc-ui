import { EvalTypeENUM } from '@kineticflux/shared-dto/enums/eval-type.enum';
import { EvalProviderENUM } from '@kineticflux/shared-dto/enums/eval-provider.enum';
import { RunCellDTO } from '@kineticflux/shared-dto/eval/run-cell.dto';
export interface ParsedSnapshot {
    expectedJson: unknown;
    evalType: EvalTypeENUM;
}
export declare function parseTestCaseSnapshot(raw: unknown): ParsedSnapshot;
interface ConfiguredModel {
    provider: EvalProviderENUM;
    modelId: string;
}
export type MergedRow = {
    kind: 'cell';
    cell: RunCellDTO;
} | {
    kind: 'placeholder';
    provider: EvalProviderENUM;
    modelId: string;
};
/**
 * Build the union of (a) every model currently configured on the test case
 * and (b) every cell produced by the displayed run. Order:
 *   1. configured models in their declared order (placeholder if no cell yet)
 *   2. cells from the run whose model isn't in the current config (orphans
 *      from a model that was removed after the run kicked off)
 */
export declare function buildMergedRows(configuredModels: readonly ConfiguredModel[] | null, cells: readonly RunCellDTO[]): MergedRow[];
export {};
//# sourceMappingURL=runResultsView.helpers.d.ts.map