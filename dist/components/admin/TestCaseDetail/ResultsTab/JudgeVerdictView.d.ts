export interface JudgeVerdict {
    equivalent: boolean;
    reasoning: string;
}
export interface JudgeVerdictViewProps {
    verdict: JudgeVerdict | null;
    judgeModel?: string;
    errorCode?: string | null;
}
export declare function JudgeVerdictView({ verdict, judgeModel, errorCode }: JudgeVerdictViewProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=JudgeVerdictView.d.ts.map