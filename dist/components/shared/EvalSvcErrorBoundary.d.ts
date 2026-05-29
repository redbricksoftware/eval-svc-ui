import { default as React } from 'react';
interface State {
    error: Error | null;
}
/**
 * Strings shown by the default fallback. Hosts that need other locales pass
 * `strings` (or a full `fallback` render-prop). Defaults are English so the
 * boundary works out-of-the-box.
 */
export interface EvalSvcErrorBoundaryStrings {
    heading: string;
    reset: string;
}
export interface EvalSvcErrorBoundaryProps {
    children: React.ReactNode;
    fallback?: (err: Error, reset: () => void) => React.ReactNode;
    /**
     * Called from componentDidCatch with the thrown error and React's component
     * stack. Lets the host forward render-time crashes to its own telemetry —
     * the boundary itself has no access to the provider's `config.onError`
     * (it can be mounted either side of the provider), so the wiring is explicit.
     */
    onError?: (error: Error, info: React.ErrorInfo) => void;
    /** Overrides for the default fallback copy (ignored when `fallback` is set). */
    strings?: Partial<EvalSvcErrorBoundaryStrings>;
}
export declare class EvalSvcErrorBoundary extends React.Component<EvalSvcErrorBoundaryProps, State> {
    state: State;
    static getDerivedStateFromError(error: Error): State;
    componentDidCatch(error: Error, info: React.ErrorInfo): void;
    reset: () => void;
    render(): string | number | bigint | boolean | Iterable<React.ReactNode> | Promise<string | number | bigint | boolean | React.ReactPortal | React.ReactElement<unknown, string | React.JSXElementConstructor<any>> | Iterable<React.ReactNode> | null | undefined> | import("react/jsx-runtime").JSX.Element | null | undefined;
}
export {};
//# sourceMappingURL=EvalSvcErrorBoundary.d.ts.map