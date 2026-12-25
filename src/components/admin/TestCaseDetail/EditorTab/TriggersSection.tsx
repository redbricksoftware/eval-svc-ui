import { useState } from 'react';
import {
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
  type UseFormSetValue,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import {
  useRevokeWebhookToken,
  useRotateWebhookToken,
} from '../../../../hooks/useWebhookToken';
import { parseEvalSvcError } from '../../../../errors/parseEvalSvcError';
import { FieldError } from '../../../shared/FieldError';
import { translateFieldError } from '../../../shared/translateFieldError';
import { EVAL_SVC_I18N_NS } from '../../../../i18n';
import type { TestCaseEditForm } from './test-case-zod-schema';

export interface TriggersSectionProps {
  control: Control<TestCaseEditForm>;
  register: UseFormRegister<TestCaseEditForm>;
  setValue: UseFormSetValue<TestCaseEditForm>;
  errors: FieldErrors<TestCaseEditForm>;
  testCaseId: string | undefined;
  hasWebhookToken: boolean;
  nextScheduledRunAt: string | null;
  disabled?: boolean;
}

const CRON_PRESETS: Array<{ labelKey: string; value: string }> = [
  { labelKey: 'editor.triggers.presets.hourly', value: '0 * * * *' },
  { labelKey: 'editor.triggers.presets.every6h', value: '0 */6 * * *' },
  { labelKey: 'editor.triggers.presets.daily', value: '0 6 * * *' },
  { labelKey: 'editor.triggers.presets.weekly', value: '0 6 * * 1' },
];

export function TriggersSection({
  control,
  register,
  setValue,
  errors,
  testCaseId,
  hasWebhookToken,
  nextScheduledRunAt,
  disabled = false,
}: TriggersSectionProps) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  const scheduleEnabled = useWatch({ control, name: 'scheduleEnabled' });
  const webhookEnabled = useWatch({ control, name: 'webhookEnabled' });
  const enabled = useWatch({ control, name: 'enabled' });

  const rotateMutation = useRotateWebhookToken();
  const revokeMutation = useRevokeWebhookToken();

  const [revealed, setRevealed] = useState<{
    token: string;
    webhookPath: string;
  } | null>(null);
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const tokenExists = hasWebhookToken || revealed !== null;

  const handleGenerate = async () => {
    if (!testCaseId) return;
    setTokenError(null);
    setCopied(false);
    try {
      const res = await rotateMutation.mutateAsync(testCaseId);
      setRevealed(res);
      setValue('webhookEnabled', true, { shouldDirty: false });
    } catch (err) {
      setTokenError(parseEvalSvcError(err).message);
    }
  };

  const handleRevoke = async () => {
    if (!testCaseId) return;
    setTokenError(null);
    setCopied(false);
    try {
      await revokeMutation.mutateAsync(testCaseId);
      setRevealed(null);
      setValue('webhookEnabled', false, { shouldDirty: false });
    } catch (err) {
      setTokenError(parseEvalSvcError(err).message);
    }
  };

  const curlSnippet = revealed
    ? `curl -X POST "<eval-svc-url>${revealed.webhookPath}" \\\n  -H "X-Eval-Webhook-Token: ${revealed.token}" \\\n  -H "Content-Type: application/json" \\\n  -d '{"triggeredBy":"ci"}'`
    : '';

  const handleCopy = async () => {
    if (!curlSnippet) return;
    try {
      await navigator.clipboard.writeText(curlSnippet);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      className="space-y-4 rounded-md border border-gray-200 bg-gray-50/50 p-4"
      aria-label={t('editor.triggers.heading')}
    >
      <div>
        <h3 className="text-sm font-medium text-gray-800">
          {t('editor.triggers.heading')}
        </h3>
        <p className="mt-0.5 text-xs text-gray-500">
          {t('editor.triggers.subheading')}
        </p>
      </div>

      {/* Timer / Cron Schedule */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            disabled={disabled}
            className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            {...register('scheduleEnabled')}
          />
          <span>{t('editor.triggers.scheduleToggle')}</span>
        </label>

        {scheduleEnabled && (
          <div className="space-y-2 pl-6">
            <div className="flex flex-wrap gap-1.5">
              {CRON_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    setValue('scheduleCron', preset.value, {
                      shouldValidate: true,
                      shouldDirty: true,
                    })
                  }
                  className="cursor-pointer rounded border border-gray-300 bg-white px-2 py-1 text-xs text-gray-700 hover:border-blue-400 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {t(preset.labelKey)}
                </button>
              ))}
            </div>

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-600">
                {t('editor.triggers.cronLabel')}
              </span>
              <input
                type="text"
                disabled={disabled}
                placeholder={t('editor.triggers.cronPlaceholder')}
                className="block w-full max-w-xs rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-mono focus-visible:outline-2 focus-visible:outline-blue-500"
                {...register('scheduleCron')}
              />
            </label>
            <p className="text-xs text-gray-500">
              {t('editor.triggers.cronHint')}
            </p>
            <FieldError
              message={translateFieldError(t, errors.scheduleCron?.message)}
            />
            {nextScheduledRunAt && (
              <p className="text-xs text-gray-600">
                {t('editor.triggers.nextRun', {
                  time: new Date(nextScheduledRunAt).toLocaleString(),
                })}
              </p>
            )}
            {!enabled && (
              <p className="text-xs text-amber-700">
                {t('editor.triggers.disabledWarning')}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Webhook Trigger */}
      <div className="space-y-2 border-t border-gray-200 pt-3">
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            disabled={disabled}
            className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            {...register('webhookEnabled')}
          />
          <span>{t('editor.triggers.webhookToggle')}</span>
        </label>

        {webhookEnabled && (
          <div className="space-y-2 pl-6">
            {!testCaseId ? (
              <p className="text-xs text-gray-500">
                {t('editor.triggers.webhookSaveFirst')}
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-gray-600">
                    {tokenExists
                      ? t('editor.triggers.webhookTokenConfigured')
                      : t('editor.triggers.webhookTokenMissing')}
                  </span>
                  <button
                    type="button"
                    disabled={disabled || rotateMutation.isPending}
                    onClick={() => void handleGenerate()}
                    className="cursor-pointer rounded border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {rotateMutation.isPending
                      ? t('editor.triggers.working')
                      : tokenExists
                        ? t('editor.triggers.rotateToken')
                        : t('editor.triggers.generateToken')}
                  </button>
                  {tokenExists && (
                    <button
                      type="button"
                      disabled={disabled || revokeMutation.isPending}
                      onClick={() => void handleRevoke()}
                      className="cursor-pointer rounded px-2.5 py-1 text-xs text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {t('editor.triggers.revokeToken')}
                    </button>
                  )}
                </div>

                {tokenError && (
                  <p className="text-xs text-red-600" role="alert">
                    {tokenError}
                  </p>
                )}

                {revealed && (
                  <div className="space-y-2 rounded-md border border-green-200 bg-green-50 p-3">
                    <p className="text-xs font-medium text-green-800">
                      {t('editor.triggers.oneTimeNotice')}
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-gray-700">
                        {t('editor.triggers.curlLabel')}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopy()}
                        className="cursor-pointer rounded border border-green-300 bg-white px-2 py-0.5 text-xs text-green-800 hover:bg-green-100"
                      >
                        {copied
                          ? t('editor.triggers.copied')
                          : t('editor.triggers.copy')}
                      </button>
                    </div>
                    <pre className="overflow-x-auto rounded border border-green-200 bg-white p-2 text-xs font-mono text-gray-800">
                      {curlSnippet}
                    </pre>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
