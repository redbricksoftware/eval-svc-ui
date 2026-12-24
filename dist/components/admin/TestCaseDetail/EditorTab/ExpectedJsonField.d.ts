import { Control, FieldErrors } from 'react-hook-form';
import { EvalTypeENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-type.enum';
import { TestCaseEditForm } from './test-case-zod-schema';
export interface ExpectedJsonFieldProps {
    control: Control<TestCaseEditForm>;
    errors: FieldErrors<TestCaseEditForm>;
    evalType: EvalTypeENUM;
    disabled?: boolean;
}
export declare function ExpectedJsonField({ control, errors, evalType, disabled, }: ExpectedJsonFieldProps): import('react').JSX.Element;
//# sourceMappingURL=ExpectedJsonField.d.ts.map