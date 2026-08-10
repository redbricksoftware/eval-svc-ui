export interface ConfirmDiscardDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: () => void;
}
/**
 * "You have unsaved changes" confirmation for IN-APP navigation, which
 * `beforeunload` never sees (it only fires on a real document unload).
 *
 * Built on the same @radix-ui/react-dialog peer as CloneDialog rather than
 * `window.confirm` — the native prompt is blocking, untranslatable and
 * unstylable, the same reasons the clone flow moved off `window.prompt`.
 */
export declare function ConfirmDiscardDialog({ open, onOpenChange, onConfirm, }: ConfirmDiscardDialogProps): import("react").JSX.Element;
//# sourceMappingURL=ConfirmDiscardDialog.d.ts.map