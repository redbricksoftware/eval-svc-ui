export interface JudgeVerdict {
    equivalent: boolean;
    reasoning: string;
    /** The judge could not be asked: `equivalent` says nothing then. */
    unavailable?: boolean;
}
export interface JudgeVerdictViewProps {
    verdict: JudgeVerdict | null;
    judgeModel?: string;
    errorCode?: string | null;
}
export declare function JudgeVerdictView({ verdict, judgeModel, errorCode }: JudgeVerdictViewProps): import('react').JSX.Element;
//# sourceMappingURL=JudgeVerdictView.d.ts.map