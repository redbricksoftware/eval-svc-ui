import { ModelSelectionDTO } from '@kineticflux/shared-dto/dist/eval/model-selection.dto';
export interface ModelsPickerProps {
    value: ModelSelectionDTO[];
    onChange: (models: ModelSelectionDTO[]) => void;
    error?: string;
    disabled?: boolean;
}
export declare function ModelsPicker({ value, onChange, error, disabled }: ModelsPickerProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=ModelsPicker.d.ts.map