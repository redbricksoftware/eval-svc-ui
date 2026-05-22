import { Control, FieldErrors } from 'react-hook-form';
import { EvalTypeENUM } from '@kineticflux/shared-dto/dist/shared/enums/eval-type.enum';
import { TestCaseEditForm } from './test-case-zod-schema';
export interface ExpectedJsonFieldProps {
    control: Control<TestCaseEditForm>;
    errors: FieldErrors<TestCaseEditForm>;
    evalType: EvalTypeENUM;
    disabled?: boolean;
}
export declare function ExpectedJsonField({ control, errors, evalType, disabled }: ExpectedJsonFieldProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=ExpectedJsonField.d.ts.map