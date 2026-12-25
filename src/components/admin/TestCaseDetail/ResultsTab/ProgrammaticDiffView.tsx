import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { EVAL_SVC_I18N_NS } from '../../../../i18n';

export interface DiffSummary {
  missingKeys: string[];
  extraKeys: string[];
  diffPaths: string[];
  /** A long list was compared with a part of the expected elements only. */
  truncated?: boolean;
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

/**
 * Compute the dotted JSON path of the property declared on each line of
 * `JSON.stringify(value, null, 2)`. Lines that don't open a property (closing
 * braces, bare array scalars, etc.) get `null`. Indentation depth (2 spaces per
 * level) drives a path stack so we always know the full path, not just the leaf
 * key — this lets us distinguish `zip` from `address.zip`.
 */
function buildLinePaths(json: string): (string | null)[] {
  const lines = json.split('\n');
  // stack[d] = the path segment(s) accumulated up to indentation depth d.
  const stack: string[] = [];
  // Track array indices per depth so array elements get a numeric segment.
  const arrayIndex: number[] = [];

  return lines.map((line) => {
    const indent = line.length - line.trimStart().length;
    const depth = Math.floor(indent / 2);
    stack.length = depth; // truncate to current depth

    const trimmed = line.trim();
    // Object property line: "key": value | "key": { | "key": [
    const keyMatch = /^"((?:[^"\\]|\\.)*)"\s*:/.exec(trimmed);
    if (keyMatch) {
      const key = keyMatch[1].replace(/\\"/g, '"');
      const parent = stack.slice(0, depth).filter(Boolean).join('.');
      const path = parent ? `${parent}.${key}` : key;
      stack[depth] = key;
      // Reset any array counter for deeper levels.
      arrayIndex[depth + 1] = 0;
      return path;
    }

    // Array element (no key) — assign a numeric segment under the parent.
    if (trimmed && !/^[[\]{},]+$/.test(trimmed)) {
      const idx = arrayIndex[depth] ?? 0;
      arrayIndex[depth] = idx + 1;
      const parent = stack.slice(0, depth).filter(Boolean).join('.');
      return parent ? `${parent}.${idx}` : `${idx}`;
    }

    return null;
  });
}

interface DiffPathSets {
  exact: Set<string>;
  ancestors: Set<string>;
}

function buildDiffPathSets(diffPaths: string[]): DiffPathSets {
  const exact = new Set<string>();
  const ancestors = new Set<string>();
  for (const p of diffPaths) {
    exact.add(p);
    let dot = p.lastIndexOf('.');
    while (dot > 0) {
      ancestors.add(p.slice(0, dot));
      dot = p.lastIndexOf('.', dot - 1);
    }
  }
  return { exact, ancestors };
}

function lineMatchesDiff(linePath: string | null, sets: DiffPathSets): boolean {
  if (!linePath) return false;
  if (sets.exact.has(linePath) || sets.ancestors.has(linePath)) return true;
  let dot = linePath.lastIndexOf('.');
  while (dot > 0) {
    if (sets.exact.has(linePath.slice(0, dot))) return true;
    dot = linePath.lastIndexOf('.', dot - 1);
  }
  return false;
}

function highlightDiffPaths(json: string, sets: DiffPathSets): React.ReactNode {
  if (sets.exact.size === 0) return <>{json}</>;
  const lines = json.split('\n');
  const linePaths = buildLinePaths(json);
  return (
    <>
      {lines.map((line, i) => {
        const isDiff = lineMatchesDiff(linePaths[i], sets);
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
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  const paths = diffSummary?.diffPaths;
  const diffSets = useMemo(() => buildDiffPathSets(paths ?? []), [paths]);
  const expectedNode = useMemo(
    () => highlightDiffPaths(prettyPrint(expectedJson), diffSets),
    [expectedJson, diffSets],
  );
  const capturedNode = useMemo(
    () => highlightDiffPaths(prettyPrint(capturedJson), diffSets),
    [capturedJson, diffSets],
  );

  return (
    <div className="space-y-3">
      {/* Side-by-side JSON panes */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            {t('diff.expected')}
          </div>
          <pre
            className="overflow-auto max-h-64 rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-mono whitespace-pre"
            tabIndex={0}
            aria-label={t('diff.expected')}
          >
            {expectedNode}
          </pre>
        </div>
        <div className="space-y-1">
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            {t('diff.captured')}
          </div>
          <pre
            className="overflow-auto max-h-64 rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-mono whitespace-pre"
            tabIndex={0}
            aria-label={t('diff.captured')}
          >
            {capturedNode}
          </pre>
        </div>
      </div>

      {/* Diff summary lists */}
      {diffSummary ? (
        <div className="space-y-2 text-xs">
          {diffSummary.missingKeys.length > 0 && (
            <div>
              <span className="font-semibold text-red-700">{t('diff.missingKeys')}</span>{' '}
              <span className="text-red-600">{diffSummary.missingKeys.join(', ')}</span>
            </div>
          )}
          {diffSummary.extraKeys.length > 0 && (
            <div>
              <span className="font-semibold text-yellow-700">{t('diff.extraKeys')}</span>{' '}
              <span className="text-yellow-600">{diffSummary.extraKeys.join(', ')}</span>
            </div>
          )}
          {diffSummary.diffPaths.length > 0 && (
            <div>
              <span className="font-semibold text-orange-700">{t('diff.diffPaths')}</span>{' '}
              <span className="text-orange-600">{diffSummary.diffPaths.join(', ')}</span>
            </div>
          )}
          {diffSummary.truncated && <div className="text-gray-500">{t('diff.truncated')}</div>}
          {!diffSummary.missingKeys.length &&
            !diffSummary.extraKeys.length &&
            !diffSummary.diffPaths.length && (
              <div className="text-green-600">{t('diff.noDiff')}</div>
            )}
        </div>
      ) : null}
    </div>
  );
}
