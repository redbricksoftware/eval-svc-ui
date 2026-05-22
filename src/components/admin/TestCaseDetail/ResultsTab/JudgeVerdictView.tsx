import React from 'react';

const STRINGS = {
  equivalent: 'Equivalent',
  notEquivalent: 'Not Equivalent',
  judgeLabel: 'Judge:',
  defaultJudge: 'default',
  nullVerdict: 'Judge has not run yet',
  judgeUnavailable: 'Judge unavailable',
};

export interface JudgeVerdict {
  equivalent: boolean;
  reasoning: string;
}

export interface JudgeVerdictViewProps {
  verdict: JudgeVerdict | null;
  judgeModel?: string;
  errorCode?: string | null;
}

export function JudgeVerdictView({ verdict, judgeModel, errorCode }: JudgeVerdictViewProps) {
  if (verdict === null || verdict === undefined) {
    const isUnavailable = errorCode === 'JUDGE_UNAVAILABLE';
    return (
      <div className="rounded-md border border-gray-200 bg-gray-50 px-4 py-3">
        <p className="text-sm text-gray-400">
          {isUnavailable ? STRINGS.judgeUnavailable : STRINGS.nullVerdict}
        </p>
      </div>
    );
  }

  return (
    <div
      className={[
        'rounded-md border px-4 py-3 space-y-2',
        verdict.equivalent
          ? 'border-green-200 bg-green-50'
          : 'border-red-200 bg-red-50',
      ].join(' ')}
      role="region"
      aria-label={verdict.equivalent ? STRINGS.equivalent : STRINGS.notEquivalent}
    >
      {/* Header */}
      <div className="flex items-center gap-2">
        <span
          className={[
            'text-sm font-semibold',
            verdict.equivalent ? 'text-green-700' : 'text-red-700',
          ].join(' ')}
          aria-live="polite"
        >
          {verdict.equivalent ? `✓ ${STRINGS.equivalent}` : `✗ ${STRINGS.notEquivalent}`}
        </span>
      </div>

      {/* Reasoning body */}
      {verdict.reasoning && (
        <p className={[
          'text-sm',
          verdict.equivalent ? 'text-green-800' : 'text-red-800',
        ].join(' ')}>
          {verdict.reasoning}
        </p>
      )}

      {/* Judge caption */}
      <p className="text-xs text-gray-400">
        {STRINGS.judgeLabel} {judgeModel ?? STRINGS.defaultJudge}
      </p>
    </div>
  );
}
