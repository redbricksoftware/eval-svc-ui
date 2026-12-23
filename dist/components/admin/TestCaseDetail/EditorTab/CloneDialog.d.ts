import { default as React } from 'react';
export interface CloneDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    defaultName: string;
    pending?: boolean;
    /** Why the last attempt failed. */
    error?: string | null;
    /** The name was changed, so `error` is of the past. */
    onEdit?: () => void;
    onConfirm: (name: string) => void;
}
/**
 * Inline rename dialog for cloning a test case. Replaces the blocking,
 * untranslatable, unstylable `window.prompt()` previously used. Built on the
 * existing @radix-ui/react-dialog peer dependency for focus trapping + a11y.
 */
export declare function CloneDialog({ open, onOpenChange, defaultName, pending, error, onEdit, onConfirm, }: CloneDialogProps): React.JSX.Element;
//# sourceMappingURL=CloneDialog.d.ts.map