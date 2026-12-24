import { useTranslation } from 'react-i18next';
import { EvalErrorCodeENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/evalErrorCode.enum';
import { EVAL_SVC_I18N_NS } from '../../../../i18n';

export interface JudgeVerdict {
  equivalent: boolean;
  reasoning: string;
  /** The judge could not be asked: `equivalent` says nothing then. */
  unavailable?: boolean;
}

export interface JudgeVerdictViewProps {
  verdict: JudgeVerdict | null;
  judgeModel?: string;
  errorCode?: string | null;
}

export function JudgeVerdictView({ verdict, judgeModel, errorCode }: JudgeVerdictViewProps) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);

  const isUnavailable = verdict?.unavailable === true || errorCode === EvalErrorCodeENUM.JUDGE_UNAVAILABLE;
  if (verdict === null || verdict === undefined || isUnavailable) {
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
