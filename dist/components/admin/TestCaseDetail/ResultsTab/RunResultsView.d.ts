import { EvalTypeENUM } from '@kineticflux/shared-dto/enums/eval-type.enum';
import { EvalProviderENUM } from '@kineticflux/shared-dto/enums/eval-provider.enum';
import { RunCellDTO } from '@kineticflux/shared-dto/eval/run-cell.dto';
interface ParsedSnapshot {
    expectedJson: unknown;
    evalType: EvalTypeENUM;
}
export declare function parseTestCaseSnapshot(raw: unknown): ParsedSnapshot;
export interface RunResultsViewProps {
    runId: string;
    testCaseId: string;
    onRerunAll?: (newRunId: string) => void;
}
export declare function RunResultsView({ runId, testCaseId, onRerunAll }: RunResultsViewProps): import("react/jsx-runtime").JSX.Element;
interface ConfiguredModel {
    provider: EvalProviderENUM;
    modelId: string;
}
type MergedRow = {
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
 *
 * Exported for unit testing.
 */
export declare function buildMergedRows(configuredModels: readonly ConfiguredModel[] | null, cells: readonly RunCellDTO[]): MergedRow[];
export {};
//# sourceMappingURL=RunResultsView.d.ts.map