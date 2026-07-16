import { default as React } from 'react';
export interface DiffSummary {
    missingKeys: string[];
    extraKeys: string[];
    diffPaths: string[];
}
export interface ProgrammaticDiffViewProps {
    expectedJson: unknown;
    capturedJson: unknown;
    diffSummary: DiffSummary | null;
}
export declare function ProgrammaticDiffView({ expectedJson, capturedJson, diffSummary, }: ProgrammaticDiffViewProps): React.JSX.Element;
//# sourceMappingURL=ProgrammaticDiffView.d.ts.map