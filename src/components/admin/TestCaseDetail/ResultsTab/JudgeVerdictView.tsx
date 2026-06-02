import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { EVAL_SVC_I18N_NS } from '../../../../i18n';

export interface JudgeVerdict {
  equivalent: boolean;
  reasoning: string;
}

// Validate the `unknown` judgeVerdict field at the cell boundary rather than
// trusting an `as` cast (the DTO types it `unknown`). Co-located with the view
// that owns the JudgeVerdict shape; the non-component export is fine here (Fast
// Refresh only loses HMR granularity for this dev-tooling file).
// eslint-disable-next-line react-refresh/only-export-components
export const judgeVerdictSchema = z.object({
  equivalent: z.boolean(),
  reasoning: z.string().default(''),
});

// The cell errorCode the worker sets when the judge model itself could not be
// reached (no API key, provider down, etc.). shared-dto has no named eval
// error-code enum yet, so this names the magic string locally rather than
// inlining it at the comparison.
const JUDGE_UNAVAILABLE = 'JUDGE_UNAVAILABLE';

export interface JudgeVerdictViewProps {
  verdict: JudgeVerdict | null;
  judgeModel?: string;
  errorCode?: string | null;
}

export function JudgeVerdictView({ verdict, judgeModel, errorCode }: JudgeVerdictViewProps) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);

  if (verdict === null || verdict === undefined) {
    const isUnavailable = errorCode === JUDGE_UNAVAILABLE;
    return (
      <div className="rounded-md border border-gray-200 bg-gray-50 px-4 py-3">
        <p className="text-sm text-gray-400">
          {isUnavailable ? t('judgeVerdict.judgeUnavailable') : t('judgeVerdict.nullVerdict')}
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
      aria-label={verdict.equivalent ? t('judgeVerdict.equivalent') : t('judgeVerdict.notEquivalent')}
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
          {verdict.equivalent ? `✓ ${t('judgeVerdict.equivalent')}` : `✗ ${t('judgeVerdict.notEquivalent')}`}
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
        {t('judgeVerdict.judgeLabel')} {judgeModel ?? t('judgeVerdict.defaultJudge')}
      </p>
    </div>
  );
}
