import { UseFormRegister } from 'react-hook-form';
import { TestCaseEditForm } from './test-case-zod-schema';
export interface InputDataFieldProps {
    register: UseFormRegister<TestCaseEditForm>;
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
}
export declare function InputDataField({ register, value, onChange, disabled }: InputDataFieldProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=InputDataField.d.ts.map