export interface JudgeVerdict {
    equivalent: boolean;
    reasoning: string;
}
export interface JudgeVerdictViewProps {
    verdict: JudgeVerdict | null;
    judgeModel?: string;
    errorCode?: string | null;
}
export declare function JudgeVerdictView({ verdict, judgeModel, errorCode }: JudgeVerdictViewProps): import("react").JSX.Element;
//# sourceMappingURL=JudgeVerdictView.d.ts.map