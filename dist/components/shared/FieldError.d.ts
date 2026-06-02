export interface FieldErrorProps {
    message?: string;
    id?: string;
}
/** Inline field error. Renders nothing when message is empty, so call sites
 *  can stop casting `errors.x?.message as string` and stop hand-rolling the
 *  conditional + role="alert" markup. */
export declare function FieldError({ message, id }: FieldErrorProps): import("react/jsx-runtime").JSX.Element | null;
//# sourceMappingURL=FieldError.d.ts.map