import { default as React } from 'react';
export interface TestCaseEditorProps {
    testCaseId: string | undefined;
    mode: 'create' | 'edit';
    onSaveAndRun: (runId: string, testCaseId: string) => void;
    onCancel?: () => void;
    onCloneSuccess?: (newId: string) => void;
    /**
     * Published whenever the form's unsaved-changes state flips (and once with
     * `false` on unmount, so a host guard can never stay armed after the editor
     * is gone).
     *
     * `beforeunload` only covers a real document unload — it does NOT fire on
     * in-app navigation. A host that can navigate away from this editor (a
     * router link, a nav tab) must block that itself; this callback is how it
     * learns there is something to block for.
     */
    onDirtyChange?: (isDirty: boolean) => void;
}
export declare function TestCaseEditor({ testCaseId, mode, onSaveAndRun, onCancel, onCloneSuccess, onDirtyChange, }: TestCaseEditorProps): React.JSX.Element;
//# sourceMappingURL=TestCaseEditor.d.ts.map