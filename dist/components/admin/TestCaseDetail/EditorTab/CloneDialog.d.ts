import { default as React } from 'react';
export interface CloneDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    defaultName: string;
    pending?: boolean;
    onConfirm: (name: string) => void;
}
/**
 * Inline rename dialog for cloning a test case. Replaces the blocking,
 * untranslatable, unstylable `window.prompt()` previously used. Built on the
 * existing @radix-ui/react-dialog peer dependency for focus trapping + a11y.
 */
export declare function CloneDialog({ open, onOpenChange, defaultName, pending, onConfirm, }: CloneDialogProps): React.JSX.Element;
//# sourceMappingURL=CloneDialog.d.ts.map