import { RunCellDTO } from '@kineticflux/shared-dto/eval/run-cell.dto';
import { EvalTypeENUM } from '@kineticflux/shared-dto/enums/eval-type.enum';
export interface ModelResultRowProps {
    cell: RunCellDTO;
    expectedJson: unknown;
    evalType: EvalTypeENUM;
    judgeModel?: string;
    onRerun: () => void;
}
export declare function ModelResultRow({ cell, expectedJson, evalType, judgeModel, onRerun }: ModelResultRowProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=ModelResultRow.d.ts.map