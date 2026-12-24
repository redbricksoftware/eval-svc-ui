import { UseFormRegister, FieldErrors } from 'react-hook-form';
import { EvalTypeENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-type.enum';
import { TestCaseEditForm } from './test-case-zod-schema';
export interface EvalPromptFieldProps {
    register: UseFormRegister<TestCaseEditForm>;
    errors: FieldErrors<TestCaseEditForm>;
    evalType: EvalTypeENUM;
    disabled?: boolean;
}
export declare function EvalPromptField({ register, errors, evalType, disabled }: EvalPromptFieldProps): import('react').JSX.Element | null;
//# sourceMappingURL=EvalPromptField.d.ts.map