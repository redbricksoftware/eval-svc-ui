import { default as React } from 'react';
import { EvalTypeENUM } from '@redbricksoftware/eval-svc-sdk/types';
export interface EvalTypePickerProps {
    value: EvalTypeENUM;
    onChange: (value: EvalTypeENUM) => void;
    disabled?: boolean;
}
export declare function EvalTypePicker({ value, onChange, disabled }: EvalTypePickerProps): React.JSX.Element;
//# sourceMappingURL=EvalTypePicker.d.ts.map