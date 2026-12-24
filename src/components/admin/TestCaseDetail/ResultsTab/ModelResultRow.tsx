import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { RunCellDTO } from '@redbricksoftware/eval-svc-shared-dto/eval/run-cell.dto';
import { EvalRunCellStatusENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-run-cell-status.enum';
import { EvalTypeENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-type.enum';
import { ProgrammaticDiffView } from './ProgrammaticDiffView';
import { JudgeVerdictView } from './JudgeVerdictView';
import { diffSummarySchema, judgeVerdictSchema } from './runResultsView.helpers';
import { formatCostUsd } from '../../../../format';
import { useEvalSvc } from '../../../../provider/evalSvcContext';
import { EVAL_SVC_I18N_NS } from '../../../../i18n';

// Module-level dedup so an unrecognized status warns once per distinct value
// rather than on every re-render (StatusPill runs in the render body).
const warnedUnknownStatuses = new Set<string>();

function StatusPill({ status }: { status: string }) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  const colorMap: Record<string, string> = {
    [EvalRunCellStatusENUM.PENDING]: 'bg-gray-100 text-gray-600',
    [EvalRunCellStatusENUM.RUNNING]: 'bg-blue-100 text-blue-700 animate-pulse',
    [EvalRunCellStatusENUM.PASSED]: 'bg-green-100 text-green-700',
    [EvalRunCellStatusENUM.FAILED]: 'bg-red-100 text-red-700',
    [EvalRunCellStatusENUM.ERRORED]: 'bg-yellow-100 text-yellow-700',
    [EvalRunCellStatusENUM.SKIPPED]: 'bg-gray-100 text-gray-400',
  };
  const isKnown = status in colorMap;
  if (!isKnown && !warnedUnknownStatuses.has(status)) {
    // A run-cell status the UI doesn't recognize (e.g. a new enum value shipped
    // server-side before the UI bundle caught up). Render a neutral "Unknown"
    // pill rather than leaking the raw enum key, and warn ONCE per distinct
    // value so the drift is observable without spamming on every re-render.
    warnedUnknownStatuses.add(status);
    console.warn(`[eval-svc-ui] Unknown run-cell status: ${status}`);
  }
  const color = isKnown ? colorMap[status] : 'bg-gray-100 text-gray-500';
  const label = isKnown
    ? t(`modelResult.statusLabels.${status}`, { defaultValue: status })
    : t('modelResult.unknownStatus');

  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${color}`}
      aria-label={t('modelResult.statusAria', { label })}
    >
      {status === EvalRunCellStatusENUM.RUNNING && (
        <span className="mr-1 inline-block h-2 w-2 rounded-full bg-blue-500 animate-ping" aria-hidden="true" />
      )}
      {label}
    </span>
  );
}

// ─── FailureDetailsView ────────────────────────────────────────────────────────

function FailureDetailsView({ cell }: { cell: RunCellDTO }) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  const { config } = useEvalSvc();

  return (
    <div className="space-y-3">
      {/* Error code + message */}
      <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3">
        <p className="text-sm font-semibold text-red-800">
          {cell.errorCode ?? t('modelResult.defaultFailureCode')}
        </p>
        {cell.errorMessage && (
          <p className="mt-1 text-xs text-red-700">{cell.errorMessage}</p>
        )}
      </div>

      {/* Metrics captured before failure */}
      {(cell.latencyMs > 0 || cell.tokensIn > 0 || cell.tokensOut > 0) && (
        <div className="flex items-center gap-4 text-xs text-gray-500">
          <span className="font-medium text-gray-600">{t('modelResult.metrics')}</span>
          <span>{cell.latencyMs}ms</span>
          <span>{cell.tokensIn}/{cell.tokensOut} tokens</span>
          <span>{formatCostUsd(cell.costUsd, config.intlLocale)}</span>
        </div>
      )}

      {/* Raw model output — key for diagnosing MODEL_OUTPUT_INVALID_JSON etc. */}
      <div className="space-y-1">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          {t('modelResult.rawOutput')}
        </p>
        {cell.capturedOutput ? (
          <pre
            className="overflow-auto max-h-64 rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-mono whitespace-pre-wrap break-all"
            tabIndex={0}
            aria-label={t('modelResult.rawOutput')}
          >
            {cell.capturedOutput}
          </pre>
        ) : (
          <p className="text-xs text-gray-400 italic">{t('modelResult.noRawOutput')}</p>
        )}
      </div>
    </div>
  );
}

export interface ModelResultRowProps {
  cell: RunCellDTO;
  expectedJson: unknown;
  evalType: EvalTypeENUM;
  judgeModel?: string;
  onRerun: () => void;
  /** This row's rerun POST is in flight. Owned by the parent, which holds one
   *  mutation per row — the state must not be shared across rows. */
  rerunPending?: boolean;
  /** Localized copy for this row's last failed rerun, or null when it succeeded
   *  / was never attempted. */
  rerunError?: string | null;
}

export function ModelResultRow({
  cell,
  expectedJson,
  evalType,
  judgeModel,
  onRerun,
  rerunPending = false,
  rerunError = null,
}: ModelResultRowProps) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  const { config } = useEvalSvc();
  const [expanded, setExpanded] = useState(false);

  const isRunning = cell.status === EvalRunCellStatusENUM.RUNNING;
  const isPending = cell.status === EvalRunCellStatusENUM.PENDING;
  const isTerminal = !isRunning && !isPending;

  const providerLabel = t(`modelResult.providerLabels.${cell.provider}`, {
    defaultValue: cell.provider,
  });
  const costDisplay = formatCostUsd(cell.costUsd, config.intlLocale);

  // Validate the `unknown` cell fields at this boundary rather than trusting an
  // `as` cast — a malformed payload safely yields `null` and skips the panel.
  const diffParse = diffSummarySchema.safeParse(cell.diffSummary);
  const diffSummary = diffParse.success ? diffParse.data : null;
  const judgeParse = judgeVerdictSchema.safeParse(cell.judgeVerdict);
  const judgeVerdict = judgeParse.success ? judgeParse.data : null;

  const hasProgrammaticDiff =
    diffSummary !== null && diffSummary !== undefined && isTerminal;
  const hasJudge = judgeVerdict !== null && judgeVerdict !== undefined && isTerminal;

  return (
    <div className="rounded-md border border-gray-200 overflow-hidden">
      {/* Collapsed header row — uses div+button pattern to avoid nested buttons */}
      <div
        className={[
          'flex items-center gap-3 px-4 py-3',
          'hover:bg-gray-50 transition-colors',
        ].join(' ')}
      >
        {/* Expand toggle — takes up most of the row */}
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={t('modelResult.expandToggleAria', {
            model: `${providerLabel}/${cell.modelId}`,
            action: expanded ? t('modelResult.collapse') : t('modelResult.expand'),
          })}
          onClick={() => isTerminal && setExpanded((e) => !e)}
          disabled={!isTerminal}
          className={[
            'flex flex-1 items-center gap-3 min-w-0 text-left',
            !isTerminal && 'cursor-default',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {/* Provider / model */}
          <span className="flex-1 min-w-0">
            <span className="text-xs text-gray-400 mr-1">{providerLabel}</span>
            <span className="text-sm font-medium text-gray-800 truncate">{cell.modelId}</span>
          </span>

          {/* Status pill */}
          <StatusPill status={cell.status} />

          {/* Metrics */}
          {isTerminal && (
            <>
              <span className="text-xs text-gray-400 tabular-nums" aria-label={t('modelResult.latencyAria', { label: 'ms', value: cell.latencyMs })}>
                {cell.latencyMs}ms
              </span>
              <span className="text-xs text-gray-400 tabular-nums" aria-label={t('modelResult.tokensAria', { in: cell.tokensIn, out: cell.tokensOut })}>
                {cell.tokensIn}/{cell.tokensOut}t
              </span>
              <span className="text-xs text-gray-500 font-medium tabular-nums" aria-label={t('modelResult.costAria', { cost: costDisplay })}>
                {costDisplay}
              </span>
            </>
          )}

          {/* Expand/collapse indicator */}
          {isTerminal && (
            <span className="text-gray-400 text-xs" aria-hidden="true">
              {expanded ? '▲' : '▼'}
            </span>
          )}
        </button>

        {/* Rerun button — sits alongside the expand toggle, NOT inside it */}
        <button
          type="button"
          onClick={onRerun}
          disabled={isRunning || rerunPending}
          aria-label={t('modelResult.rerunAria', {
            rerun: t('modelResult.rerun'),
            model: `${providerLabel}/${cell.modelId}`,
          })}
          className="ml-1 cursor-pointer rounded px-2 py-0.5 text-xs border border-gray-300 text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-blue-500"
        >
          {t('modelResult.rerun')}
        </button>
      </div>

      {/* Rerun failure for THIS row — sits under the header so the message is
          adjacent to the button that produced it, and survives collapse. */}
      {rerunError && (
        <p className="border-t border-red-100 bg-red-50 px-4 py-2 text-xs text-red-600" role="alert">
          {rerunError}
        </p>
      )}

      {/* Expanded body */}
      {expanded && isTerminal && (
        <div className="border-t border-gray-200 px-4 py-4 space-y-4 bg-white">
          {/* ERRORED */}
          {cell.status === EvalRunCellStatusENUM.ERRORED && (
            <div className="rounded-md border border-yellow-200 bg-yellow-50 px-4 py-3">
              <p className="text-sm font-semibold text-yellow-800">{cell.errorCode ?? t('modelResult.unknownErrorCode')}</p>
              {cell.errorMessage && (
                <p className="mt-1 text-xs text-yellow-700">{cell.errorMessage}</p>
              )}
            </div>
          )}

          {/* A3: FAILED with no diffSummary — show error code + message + raw output + metrics */}
          {cell.status === EvalRunCellStatusENUM.FAILED && !hasProgrammaticDiff && !hasJudge && (
            <FailureDetailsView cell={cell} />
          )}

          {/* Text eval modes (RUBRIC, TEXT_CLOSE): always use JudgeVerdictView
              (verdict may be null while pending) — there is no programmatic diff. */}
          {evalType === EvalTypeENUM.RUBRIC ||
          evalType === EvalTypeENUM.TEXT_CLOSE ? (
            <JudgeVerdictView
              verdict={judgeVerdict}
              judgeModel={judgeModel}
              errorCode={cell.errorCode}
            />
          ) : (
            <>
              {/* Programmatic diff (PASSED/FAILED with diffSummary) */}
              {hasProgrammaticDiff && (
                <ProgrammaticDiffView
                  expectedJson={expectedJson}
                  capturedJson={cell.capturedJson}
                  diffSummary={diffSummary}
                />
              )}

              {/* Judge verdict for hybrid modes (JSON_REQUIRED_CLOSE, JSON_EXACT_SHAPE_CLOSE) */}
              {hasJudge && (
                <JudgeVerdictView
                  verdict={judgeVerdict}
                  judgeModel={judgeModel}
                  errorCode={cell.errorCode}
                />
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
