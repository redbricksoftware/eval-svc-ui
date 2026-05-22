import { default as React } from 'react';
interface State {
    error: Error | null;
}
export interface EvalSvcErrorBoundaryProps {
    children: React.ReactNode;
    fallback?: (err: Error, reset: () => void) => React.ReactNode;
}
export declare class EvalSvcErrorBoundary extends React.Component<EvalSvcErrorBoundaryProps, State> {
    state: State;
    static getDerivedStateFromError(error: Error): State;
    reset: () => void;
    render(): string | number | bigint | boolean | Iterable<React.ReactNode> | Promise<string | number | bigint | boolean | React.ReactPortal | React.ReactElement<unknown, string | React.JSXElementConstructor<any>> | Iterable<React.ReactNode> | null | undefined> | import("react/jsx-runtime").JSX.Element | null | undefined;
}
export {};
//# sourceMappingURL=EvalSvcErrorBoundary.d.ts.map