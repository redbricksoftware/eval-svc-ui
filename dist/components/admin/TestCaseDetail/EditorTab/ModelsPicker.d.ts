import { default as React } from 'react';
import { ModelSelectionDTO } from '@redbricksoftware/eval-svc-sdk/types';
export interface ModelsPickerProps {
    value: ModelSelectionDTO[];
    onChange: (models: ModelSelectionDTO[]) => void;
    error?: string;
    disabled?: boolean;
}
export declare function ModelsPicker({ value, onChange, error, disabled }: ModelsPickerProps): React.JSX.Element;
//# sourceMappingURL=ModelsPicker.d.ts.map