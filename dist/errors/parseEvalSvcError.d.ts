export interface EvalSvcError {
    status: number | null;
    code: string;
    field: string | null;
    message: string;
}
export declare function parseEvalSvcError(err: unknown): EvalSvcError;
//# sourceMappingURL=parseEvalSvcError.d.ts.map