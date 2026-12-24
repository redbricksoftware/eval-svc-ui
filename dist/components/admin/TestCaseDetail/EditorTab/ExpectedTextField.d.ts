import { UseFormRegister, FieldErrors } from 'react-hook-form';
import { EvalTypeENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-type.enum';
import { TestCaseEditForm } from './test-case-zod-schema';
export interface ExpectedTextFieldProps {
    register: UseFormRegister<TestCaseEditForm>;
    errors: FieldErrors<TestCaseEditForm>;
    evalType: EvalTypeENUM;
    disabled?: boolean;
}
/**
 * Gold-reference editor for TEXT_CLOSE (H15). The judge compares the model's
 * free-form text output against this expected answer. Shown ONLY for TEXT_CLOSE:
 * RUBRIC grades against the eval prompt (no gold) and JSON modes use the Expected
 * JSON editor.
 */
export declare function ExpectedTextField({ register, errors, evalType, disabled, }: ExpectedTextFieldProps): import('react').JSX.Element | null;
//# sourceMappingURL=ExpectedTextField.d.ts.map