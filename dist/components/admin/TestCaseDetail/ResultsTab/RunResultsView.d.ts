import { default as React } from 'react';
export interface RunResultsViewProps {
    runId: string;
    testCaseId: string;
    onRerunAll?: (newRunId: string) => void;
}
export declare function RunResultsView({ runId, testCaseId, onRerunAll }: RunResultsViewProps): React.JSX.Element;
//# sourceMappingURL=RunResultsView.d.ts.map