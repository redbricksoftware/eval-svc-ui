import { RunCellDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/run-cell.dto';
import { EvalTypeENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-type.enum';
export interface ModelResultRowProps {
    cell: RunCellDTO;
    expectedJson: unknown;
    evalType: EvalTypeENUM;
    judgeModel?: string;
    onRerun: () => void;
    /** This row's rerun POST is in flight. Owned by the parent, which holds one
     *  mutation per row — the state must not be shared across rows. */
    rerunPending?: boolean;
    /** Localized copy for this row's last failed rerun, or null when it succeeded
     *  / was never attempted. */
    rerunError?: string | null;
}
export declare function ModelResultRow({ cell, expectedJson, evalType, judgeModel, onRerun, rerunPending, rerunError, }: ModelResultRowProps): import('react').JSX.Element;
//# sourceMappingURL=ModelResultRow.d.ts.map