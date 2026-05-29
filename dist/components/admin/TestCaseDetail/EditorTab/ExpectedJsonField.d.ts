import { Control, FieldErrors, UseFormClearErrors, UseFormSetError } from 'react-hook-form';
import { EvalTypeENUM } from '@kineticflux/shared-dto/enums/eval-type.enum';
import { TestCaseEditForm } from './test-case-zod-schema';
export interface ExpectedJsonFieldProps {
    control: Control<TestCaseEditForm>;
    errors: FieldErrors<TestCaseEditForm>;
    evalType: EvalTypeENUM;
    disabled?: boolean;
    setError: UseFormSetError<TestCaseEditForm>;
    clearErrors: UseFormClearErrors<TestCaseEditForm>;
}
export declare function ExpectedJsonField({ control, errors, evalType, disabled, setError, clearErrors, }: ExpectedJsonFieldProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=ExpectedJsonField.d.ts.map