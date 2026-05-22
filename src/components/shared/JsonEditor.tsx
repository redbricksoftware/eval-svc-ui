import React, { useCallback } from 'react';
import CodeMirror, { type ReactCodeMirrorProps } from '@uiw/react-codemirror';
import { json, jsonParseLinter } from '@codemirror/lang-json';
import { linter } from '@codemirror/lint';

export interface JsonEditorProps {
  value: string;
  onChange: (v: string) => void;
  onValidJsonChange?: (parsed: unknown) => void;
  height?: string;
  readOnly?: boolean;
  className?: string;
}

const extensions: ReactCodeMirrorProps['extensions'] = [
  json(),
  linter(jsonParseLinter()),
];

/**
 * A CodeMirror-based JSON editor with syntax highlighting and live lint diagnostics.
 * `onValidJsonChange` is called only when the current value is valid JSON.
 */
export function JsonEditor({
  value,
  onChange,
  onValidJsonChange,
  height = '200px',
  readOnly = false,
  className,
}: JsonEditorProps) {
  const handleChange = useCallback(
    (v: string) => {
      onChange(v);
      if (onValidJsonChange) {
        try {
          const parsed = JSON.parse(v);
          onValidJsonChange(parsed);
        } catch {
          // not valid JSON yet — don't call onValidJsonChange
        }
      }
    },
    [onChange, onValidJsonChange],
  );

  return (
    <CodeMirror
      value={value}
      height={height}
      extensions={extensions}
      onChange={handleChange}
      readOnly={readOnly}
      className={className}
      basicSetup={{
        lineNumbers: true,
        foldGutter: true,
        bracketMatching: true,
        autocompletion: true,
      }}
    />
  );
}
