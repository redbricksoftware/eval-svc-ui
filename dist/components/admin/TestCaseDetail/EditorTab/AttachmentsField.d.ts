import { EvalAttachmentRefDTO } from '@redbricksoftware/eval-svc-sdk/types';
export interface AttachmentsFieldProps {
    value: EvalAttachmentRefDTO[];
    onChange: (next: EvalAttachmentRefDTO[]) => void;
    error?: string;
    disabled?: boolean;
}
export declare function AttachmentsField({ value, onChange, error, disabled, }: AttachmentsFieldProps): import('react').JSX.Element;
//# sourceMappingURL=AttachmentsField.d.ts.map