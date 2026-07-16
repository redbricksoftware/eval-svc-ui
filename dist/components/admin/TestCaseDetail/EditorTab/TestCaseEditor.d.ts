import { default as React } from 'react';
export interface TestCaseEditorProps {
    testCaseId: string | undefined;
    mode: 'create' | 'edit';
    onSaveAndRun: (runId: string, testCaseId: string) => void;
    onCancel?: () => void;
    onCloneSuccess?: (newId: string) => void;
}
export declare function TestCaseEditor({ testCaseId, mode, onSaveAndRun, onCancel, onCloneSuccess, }: TestCaseEditorProps): React.JSX.Element;
//# sourceMappingURL=TestCaseEditor.d.ts.map