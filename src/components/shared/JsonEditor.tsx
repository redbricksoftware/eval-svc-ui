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

// JSON.parse runs on every keystroke to feed `onValidJsonChange`. For a large
// paste (a 5MB expected-JSON blob) that parse is synchronous and re-runs on
// each subsequent edit, freezing the editor. Above this threshold we skip the
// eager parse: the raw string is still propagated via onChange, but the parsed
// callback waits until the value shrinks back under the limit. 256KB comfortably
// covers realistic expected-JSON while capping the worst-case main-thread cost.
const MAX_EAGER_PARSE_BYTES = 256 * 1024;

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
        // Skip the eager parse for very large documents to keep typing
        // responsive — the raw value is already propagated above. `.length` is
        // the UTF-16 code-unit count, a cheap and conservative proxy for byte
        // size (always >= the parse cost we're guarding against).
        if (v.length > MAX_EAGER_PARSE_BYTES) return;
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
