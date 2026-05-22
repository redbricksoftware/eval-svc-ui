import { EvalTypeENUM } from '@kineticflux/shared-dto/dist/shared/enums/eval-type.enum';
export interface EvalTypePickerProps {
    value: EvalTypeENUM;
    onChange: (value: EvalTypeENUM) => void;
    disabled?: boolean;
}
export declare function EvalTypePicker({ value, onChange, disabled }: EvalTypePickerProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=EvalTypePicker.d.ts.map