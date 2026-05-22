export interface JsonEditorProps {
    value: string;
    onChange: (v: string) => void;
    onValidJsonChange?: (parsed: unknown) => void;
    height?: string;
    readOnly?: boolean;
    className?: string;
}
/**
 * A CodeMirror-based JSON editor with syntax highlighting and live lint diagnostics.
 * `onValidJsonChange` is called only when the current value is valid JSON.
 */
export declare function JsonEditor({ value, onChange, onValidJsonChange, height, readOnly, className, }: JsonEditorProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=JsonEditor.d.ts.map