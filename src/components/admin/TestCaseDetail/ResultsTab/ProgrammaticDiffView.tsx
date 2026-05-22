import React from 'react';

const STRINGS = {
  expected: 'Expected',
  captured: 'Actual',
  missingKeys: 'Missing keys:',
  extraKeys: 'Extra keys:',
  diffPaths: 'Value differences:',
  noExpected: '(none)',
  noCaptured: '(none)',
  noDiff: 'No differences detected',
};

export interface DiffSummary {
  missingKeys: string[];
  extraKeys: string[];
  diffPaths: string[];
}

export interface ProgrammaticDiffViewProps {
  expectedJson: unknown;
  capturedJson: unknown;
  diffSummary: DiffSummary | null;
}

function prettyPrint(value: unknown): string {
  if (value === null || value === undefined) return '(empty)';
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function highlightDiffPaths(json: string, diffPaths: string[]): React.ReactNode {
  if (!diffPaths.length) return <>{json}</>;
  // Simple approach: highlight lines that contain diff paths
  const lines = json.split('\n');
  return (
    <>
      {lines.map((line, i) => {
        const isDiff = diffPaths.some((path) => line.includes(`"${path.split('.').pop()}"`));
        return (
          <span key={i}>
            {isDiff ? (
              <span className="bg-red-100 text-red-800">{line}</span>
            ) : (
              line
            )}
            {i < lines.length - 1 ? '\n' : ''}
          </span>
        );
      })}
    </>
  );
}

export function ProgrammaticDiffView({
  expectedJson,
  capturedJson,
  diffSummary,
}: ProgrammaticDiffViewProps) {
  const expectedStr = prettyPrint(expectedJson);
  const capturedStr = prettyPrint(capturedJson);
  const paths = diffSummary?.diffPaths ?? [];

  return (
    <div className="space-y-3">
      {/* Side-by-side JSON panes */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            {STRINGS.expected}
          </div>
          <pre
            className="overflow-auto max-h-64 rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-mono whitespace-pre"
            tabIndex={0}
            aria-label={STRINGS.expected}
          >
            {highlightDiffPaths(expectedStr, paths)}
          </pre>
        </div>
        <div className="space-y-1">
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            {STRINGS.captured}
          </div>
          <pre
            className="overflow-auto max-h-64 rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-mono whitespace-pre"
            tabIndex={0}
            aria-label={STRINGS.captured}
          >
            {highlightDiffPaths(capturedStr, paths)}
          </pre>
        </div>
      </div>

      {/* Diff summary lists */}
      {diffSummary ? (
        <div className="space-y-2 text-xs">
          {diffSummary.missingKeys.length > 0 && (
            <div>
              <span className="font-semibold text-red-700">{STRINGS.missingKeys}</span>{' '}
              <span className="text-red-600">{diffSummary.missingKeys.join(', ')}</span>
            </div>
          )}
          {diffSummary.extraKeys.length > 0 && (
            <div>
              <span className="font-semibold text-yellow-700">{STRINGS.extraKeys}</span>{' '}
              <span className="text-yellow-600">{diffSummary.extraKeys.join(', ')}</span>
            </div>
          )}
          {diffSummary.diffPaths.length > 0 && (
            <div>
              <span className="font-semibold text-orange-700">{STRINGS.diffPaths}</span>{' '}
              <span className="text-orange-600">{diffSummary.diffPaths.join(', ')}</span>
            </div>
          )}
          {!diffSummary.missingKeys.length &&
            !diffSummary.extraKeys.length &&
            !diffSummary.diffPaths.length && (
              <div className="text-green-600">{STRINGS.noDiff}</div>
            )}
        </div>
      ) : null}
    </div>
  );
}
