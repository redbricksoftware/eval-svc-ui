import { RunCellDTO } from '@kineticflux/shared-dto/dist/eval/run-cell.dto';
import { EvalTypeENUM } from '@kineticflux/shared-dto/dist/shared/enums/eval-type.enum';
export interface ModelResultRowProps {
    cell: RunCellDTO;
    expectedJson: unknown;
    evalType: EvalTypeENUM;
    onRerun: () => void;
}
export declare function ModelResultRow({ cell, expectedJson, evalType, onRerun }: ModelResultRowProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=ModelResultRow.d.ts.map