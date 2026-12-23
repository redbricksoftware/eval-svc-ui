import { default as React } from 'react';
export interface DiffSummary {
    missingKeys: string[];
    extraKeys: string[];
    diffPaths: string[];
    /** A long list was compared with a part of the expected elements only. */
    truncated?: boolean;
}
export interface ProgrammaticDiffViewProps {
    expectedJson: unknown;
    capturedJson: unknown;
    diffSummary: DiffSummary | null;
}
export declare function ProgrammaticDiffView({ expectedJson, capturedJson, diffSummary, }: ProgrammaticDiffViewProps): React.JSX.Element;
//# sourceMappingURL=ProgrammaticDiffView.d.ts.map