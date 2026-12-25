import { Control, FieldErrors, UseFormRegister, UseFormSetValue } from 'react-hook-form';
import { EvalTypeENUM } from '@redbricksoftware/eval-svc-sdk/types';
import { TestCaseEditForm } from './test-case-zod-schema';
export interface OutputContractSectionProps {
    control: Control<TestCaseEditForm>;
    register: UseFormRegister<TestCaseEditForm>;
    setValue: UseFormSetValue<TestCaseEditForm>;
    errors: FieldErrors<TestCaseEditForm>;
    evalType: EvalTypeENUM;
    expectedJson: unknown;
    disabled?: boolean;
}
export declare function OutputContractSection({ control, register, setValue, errors, evalType, expectedJson, disabled, }: OutputContractSectionProps): import('react').JSX.Element;
//# sourceMappingURL=OutputContractSection.d.ts.map