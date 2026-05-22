import { RunCellDTO } from '@kineticflux/shared-dto/dist/eval/run-cell.dto';
export interface ModelResultRowProps {
    cell: RunCellDTO;
    expectedJson: unknown;
    onRerun: () => void;
}
export declare function ModelResultRow({ cell, expectedJson, onRerun }: ModelResultRowProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=ModelResultRow.d.ts.map