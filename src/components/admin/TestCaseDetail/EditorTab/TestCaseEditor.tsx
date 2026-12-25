import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { useForm, Controller, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import {
  EvalOutputEnforcementENUM,
  EvalOutputFormatENUM,
  EvalTypeENUM,
} from '@redbricksoftware/eval-svc-sdk/types';
import { useTestCase } from '../../../../hooks/useTestCase';
import { useCreateTestCase } from '../../../../hooks/useCreateTestCase';
import { useUpdateTestCase } from '../../../../hooks/useUpdateTestCase';
import { useCloneTestCase } from '../../../../hooks/useCloneTestCase';
import { useOneAtATime } from '../../../../hooks/useOneAtATime';
import { useRerunRun } from '../../../../hooks/useRerunRun';
import { parseEvalSvcError } from '../../../../errors/parseEvalSvcError';
import { CloneDialog } from './CloneDialog';
import {
  InvalidJson,
  testCaseEditSchema,
  evalTypeIsTextEval,
  evalTypeShowsEvalPrompt,
  type TestCaseEditForm,
} from './test-case-zod-schema';
import { EvalTypePicker } from './EvalTypePicker';
import { ExpectedJsonField } from './ExpectedJsonField';
import { ExpectedTextField } from './ExpectedTextField';
import { OutputContractSection } from './OutputContractSection';
import { TriggersSection } from './TriggersSection';
import { AdvancedJudgeSection } from './AdvancedJudgeSection';
import { EvalPromptField } from './EvalPromptField';
import { ModelsPicker } from './ModelsPicker';
import { InputDataField } from './InputDataField';
import { AttachmentsField } from './AttachmentsField';
import { FieldError } from '../../../shared/FieldError';
import { translateFieldError } from '../../../shared/translateFieldError';
import { EVAL_SVC_I18N_NS } from '../../../../i18n';

const DEFAULT_VALUES: Partial<TestCaseEditForm> = {
  name: '',
  description: null,
  systemPrompt: '',
  userPrompt: '',
  inputData: '',
  evalType: EvalTypeENUM.JSON_REQUIRED_CLOSE,
  outputFormat: null,
  outputSchema: null,
  outputSample: null,
  outputEnforcement: EvalOutputEnforcementENUM.NONE,
  judgeModelProvider: null,
  judgeModelId: null,
  scheduleEnabled: false,
  scheduleCron: null,
  webhookEnabled: false,
  expectedJson: null,
  expectedText: null,
  evalPrompt: null,
  models: [],
  tags: [],
  attachments: [],
  enabled: true,
};

/**
 * The form fields that render an inline error (a <FieldError>, or ModelsPicker's
 * inline error) — the ONLY paths a server field-error can visibly land on via
 * setError(). A server error naming anything else (tags / enabled / evalType, or
 * an unknown/nested key) has no inline surface, so applyApiError routes it to the
 * global banner instead of setError()-ing it into a field nobody displays. Keep this in sync with the FieldError/error props
 * rendered in the form below.
 */
const FIELD_ERROR_RENDERED: ReadonlySet<string> = new Set<keyof TestCaseEditForm>([
  'name',
  'description',
  'inputData',
  'systemPrompt',
  'userPrompt',
  'outputSchema',
  'outputSample',
  'judgeModelProvider',
  'judgeModelId',
  'scheduleCron',
  'expectedJson',
  'expectedText',
  'evalPrompt',
  'models',
  'attachments',
]);

export interface TestCaseEditorProps {
  testCaseId: string | undefined;
  mode: 'create' | 'edit';
  onSaveAndRun: (runId: string, testCaseId: string) => void;
  onCancel?: () => void;
  onCloneSuccess?: (newId: string) => void;
  /**
   * Published whenever the form's unsaved-changes state flips (and once with
   * `false` on unmount, so a host guard can never stay armed after the editor
   * is gone).
   *
   * `beforeunload` only covers a real document unload — it does NOT fire on
   * in-app navigation. A host that can navigate away from this editor (a
   * router link, a nav tab) must block that itself; this callback is how it
   * learns there is something to block for.
   */
  onDirtyChange?: (isDirty: boolean) => void;
}

export function TestCaseEditor({
  testCaseId,
  mode,
  onSaveAndRun,
  onCancel,
  onCloneSuccess,
  onDirtyChange,
}: TestCaseEditorProps) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  // After a successful create, subsequent saves target the created id (edit
  // semantics) so re-clicking Save can't trigger a duplicate-name conflict.
  const [createdId, setCreatedId] = useState<string | null>(null);
  const effectiveId = testCaseId ?? createdId ?? undefined;
  const isEdit = (mode === 'edit' && Boolean(testCaseId)) || Boolean(createdId);

  const {
    data: existing,
    isLoading,
    isError: existingLoadFailed,
    refetch: refetchExisting,
  } = useTestCase(testCaseId ?? '');

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<TestCaseEditForm, unknown, TestCaseEditForm>({
    // TODO(zod-v4-rhf-compat): remove cast when @hookform/resolvers ships zod v4
    // type alignment. The `as any` suppresses the resolver output-shape mismatch
    // between zod v4's inferred type and RHF v7's generic parameter; it does not
    // affect runtime behaviour. Track https://github.com/react-hook-form/resolvers/issues
    // for a zod v4 compatible release.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(testCaseEditSchema) as any,
    defaultValues: DEFAULT_VALUES as TestCaseEditForm,
  });

  // Tags input is uncontrolled-against-RHF: a local raw string preserves the
  // exact text (trailing comma, whitespace, cursor position) while we project
  // the parsed string[] into the form on each change.
  const [tagsText, setTagsText] = useState<string>('');

  // Populate the form ONCE, on first hydration. Background revalidation
  // produces a new `existing` reference; re-running reset() on every new ref
  // would nuke in-progress edits and clear isDirty (defeating the beforeunload
  // guard). The one-shot ref ensures hydration happens exactly once.
  const hasHydratedRef = useRef(false);
  useEffect(() => {
    if (existing && !hasHydratedRef.current) {
      hasHydratedRef.current = true;
      reset({
        name: existing.name,
        description: existing.description ?? null,
        systemPrompt: existing.systemPrompt,
        userPrompt: existing.userPrompt,
        inputData: existing.inputData,
        evalType: existing.evalType,
        outputFormat: existing.outputFormat ?? null,
        outputSchema: existing.outputSchema ?? null,
        outputSample: existing.outputSample ?? null,
        outputEnforcement: existing.outputEnforcement ?? EvalOutputEnforcementENUM.NONE,
        judgeModelProvider: existing.judgeModelProvider ?? null,
        judgeModelId: existing.judgeModelId ?? null,
        scheduleEnabled: existing.scheduleEnabled ?? false,
        scheduleCron: existing.scheduleCron ?? null,
        webhookEnabled: existing.webhookEnabled ?? false,
        expectedJson: existing.expectedJson ?? null,
        expectedText: existing.expectedText ?? null,
        evalPrompt: existing.evalPrompt ?? null,
        models: existing.models ?? [],
        tags: existing.tags ?? [],
        attachments: existing.attachments ?? [],
        enabled: existing.enabled,
      });
      setTagsText((existing.tags ?? []).join(', '));
    }
  }, [existing, reset]);

  // The "Saved" pill auto-reverts to idle after 2s. Track the timer so rapid
  // saves don't stack pending timers and an unmount within the window can't
  // fire setState on a gone component (EVALUI-PERF-010).
  const saveResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (saveResetTimerRef.current) clearTimeout(saveResetTimerRef.current);
    },
    [],
  );

  const evalType = useWatch({ control, name: 'evalType' });
  const inputDataValue = useWatch({ control, name: 'inputData' });
  const attachmentsValue = useWatch({ control, name: 'attachments' }) ?? [];
  const nameValue = useWatch({ control, name: 'name' });
  const expectedJson = useWatch({ control, name: 'expectedJson' });

  const createMutation = useCreateTestCase();
  const updateMutation = useUpdateTestCase();
  const cloneMutation = useCloneTestCase();
  const runMutation = useRerunRun();

  // Inline clone dialog (replaces window.prompt — blocking + untranslatable).
  const [cloneDialogOpen, setCloneDialogOpen] = useState(false);

  // Save lifecycle for the status pill. `idle` covers both a pristine form
  // and a recently-saved-then-faded state; `dirty` is derived from RHF's
  // isDirty and overrides idle. `saving` and `saved` are explicit transitions.
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [globalError, setGlobalError] = useState<string | null>(null);

  // Warn before unload if the form has unsaved changes. Mirrors the web/ flow-editor
  // convention (CLAUDE.md): explicit Save button + beforeunload guard tied to dirty.
  //
  // Deliberately NOT suppressed while `saveState === 'saving'`: mid-flight the
  // form is still dirty and the save outcome is unknown, so closing the tab
  // then is exactly when the warning earns its keep. Once the save succeeds
  // the submit handler resets the form, isDirty goes false and this effect
  // detaches on its own.
  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      // Modern browsers ignore the custom string but require returnValue to be set.
      e.returnValue = t('editor.beforeUnloadPrompt');
      return t('editor.beforeUnloadPrompt');
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty, t]);

  // Publish dirty state to the host so it can guard IN-APP navigation, which
  // beforeunload never sees. Held in a ref so an inline (non-memoized) callback
  // prop can't make this fire on every render — it notifies on isDirty flips
  // only, plus a final `false` on unmount so a host guard can't stay armed.
  const onDirtyChangeRef = useRef(onDirtyChange);
  useEffect(() => {
    onDirtyChangeRef.current = onDirtyChange;
  });
  useEffect(() => {
    onDirtyChangeRef.current?.(isDirty);
  }, [isDirty]);
  useEffect(() => () => onDirtyChangeRef.current?.(false), []);

  const applyApiError = (err: unknown, fallbackMsg: string) => {
    const parsed = parseEvalSvcError(err);
    // A field with no inline error surface (see FIELD_ERROR_RENDERED) would
    // swallow the message on setError(). Route anything the form doesn't display
    // inline to the global banner: a failed save must never be silent.
    if (parsed.field && FIELD_ERROR_RENDERED.has(parsed.field)) {
      setError(parsed.field as keyof TestCaseEditForm, { message: parsed.message });
    } else {
      setGlobalError(parsed.message || fallbackMsg);
    }
  };

  /**
   * Form values as an update. null clears a field that is empty, or that the eval
   * type does not use and the form hides: eval-svc leaves an absent field as it
   * is, and then refuses the old value for the new eval type.
   */
  const toUpdateDto = (data: TestCaseEditForm) => {
    const isText = evalTypeIsTextEval(data.evalType);
    const effectiveFormat =
      data.outputFormat ??
      (isText ? EvalOutputFormatENUM.TEXT : EvalOutputFormatENUM.JSON);
    const normalizedSchema =
      effectiveFormat === EvalOutputFormatENUM.JSON &&
      data.outputSchema &&
      !(data.outputSchema instanceof InvalidJson)
        ? (data.outputSchema as Record<string, unknown>)
        : null;
    const normalizedSample = data.outputSample?.trim()
      ? data.outputSample
      : null;
    return {
      ...data,
      // An emptied text field holds '', which eval-svc refuses as a prompt.
      description: data.description?.trim() ? data.description : null,
      outputFormat: effectiveFormat,
      outputSchema: normalizedSchema,
      outputSample: normalizedSample,
      outputEnforcement: data.outputEnforcement,
      judgeModelProvider: data.judgeModelProvider ?? null,
      judgeModelId: data.judgeModelId?.trim() ? data.judgeModelId.trim() : null,
      scheduleEnabled: data.scheduleEnabled,
      scheduleCron: data.scheduleCron?.trim() ? data.scheduleCron.trim() : null,
      webhookEnabled: data.webhookEnabled,
      evalPrompt: evalTypeShowsEvalPrompt(data.evalType) && data.evalPrompt?.trim() ? data.evalPrompt : null,
      expectedJson: isText ? null : data.expectedJson,
      expectedText: data.evalType === EvalTypeENUM.TEXT_CLOSE ? data.expectedText : null,
      attachments: data.attachments ?? [],
    };
  };

  /** Form values as a new test case, where an empty field is absent. */
  const toCreateDto = (data: TestCaseEditForm) => {
    const dto = toUpdateDto(data);
    return {
      ...dto,
      description: dto.description ?? undefined,
      outputFormat: dto.outputFormat ?? undefined,
      outputSchema: dto.outputSchema ?? undefined,
      outputSample: dto.outputSample ?? undefined,
      judgeModelProvider: dto.judgeModelProvider ?? undefined,
      judgeModelId: dto.judgeModelId ?? undefined,
      scheduleCron: dto.scheduleCron ?? undefined,
      evalPrompt: dto.evalPrompt ?? undefined,
      expectedJson: dto.expectedJson ?? undefined,
      expectedText: dto.expectedText ?? undefined,
    };
  };

  /** An error that no field shows. Save would do nothing, and not say so. */
  const onInvalid = (invalid: typeof errors) => {
    const isHidden = Object.entries(invalid).some(([field, error]) => !FIELD_ERROR_RENDERED.has(field) || !error?.message);
    setGlobalError(isHidden ? t('editor.errors.invalid') : null);
  };

  const oneAtATime = useOneAtATime();
  const submit = (event: SyntheticEvent, send: () => Promise<void>) => {
    event.preventDefault();
    oneAtATime((done) => void send().finally(done));
  };

  const save = () => handleSubmit(async (data) => {
    setGlobalError(null);
    setSaveState('saving');
    try {
      if (isEdit && effectiveId) {
        await updateMutation.mutateAsync({ id: effectiveId, dto: toUpdateDto(data) });
      } else {
        const created = await createMutation.mutateAsync(toCreateDto(data));
        // Subsequent saves target the created id (edit semantics) so a repeat
        // Save can't conflict on the unique name.
        setCreatedId(created.id);
      }
      // Everything in the form is now persisted, so it is no longer dirty.
      // Re-baselining RHF's defaults to the saved values is what makes
      // isDirty (and therefore the pill, the unload guard and onDirtyChange)
      // tell the truth after a save.
      reset(data);
      setSaveState('saved');
      if (saveResetTimerRef.current) clearTimeout(saveResetTimerRef.current);
      saveResetTimerRef.current = setTimeout(() => {
        saveResetTimerRef.current = null;
        setSaveState('idle');
      }, 2000);
    } catch (err) {
      setSaveState('idle');
      applyApiError(err, t('editor.errors.saveFailed'));
    }
  }, onInvalid)();

  const saveAndRun = () => handleSubmit(async (data) => {
    setGlobalError(null);
    setSaveState('saving');
    if (isEdit && effectiveId) {
      // Existing test case: PATCH then run as two steps so a run failure after a
      // successful save surfaces partial-success messaging instead of the
      // generic "Save & Run failed" (mirrors the create branch below — L14).
      try {
        await updateMutation.mutateAsync({ id: effectiveId, dto: toUpdateDto(data) });
      } catch (err) {
        setSaveState('idle');
        applyApiError(err, t('editor.errors.saveAndRunFailed'));
        return;
      }
      // Persisted — re-baseline so the form stops reporting itself dirty
      // (whatever the run does next).
      reset(data);
      // Save succeeded. If the run fails now, the test case IS saved — say so.
      try {
        const runResult = await runMutation.mutateAsync({ testCaseId: effectiveId });
        setSaveState('idle');
        onSaveAndRun(runResult.runId, effectiveId);
      } catch {
        setSaveState('idle');
        setGlobalError(t('editor.errors.savedButRunFailed'));
      }
      return;
    }

    // Create mode: POST to create, then POST to run. No redundant PATCH against
    // the just-created resource (the old path called saveAndRun = PATCH+run).
    let created: { id: string } | undefined;
    try {
      created = await createMutation.mutateAsync(toCreateDto(data));
      setCreatedId(created.id);
      reset(data);
    } catch (err) {
      setSaveState('idle');
      // This is the Save & Run action; report the Save & Run failure copy, the
      // same as the edit branch above — the create failed, so nothing ran.
      applyApiError(err, t('editor.errors.saveAndRunFailed'));
      return;
    }
    // Create succeeded. If the run fails now, surface partial-success messaging
    // instead of "Save & Run failed" — the test case IS saved, and re-clicking
    // Save would otherwise hit a unique-name conflict (now avoided via createdId).
    try {
      const runResult = await runMutation.mutateAsync({ testCaseId: created.id });
      setSaveState('idle');
      onSaveAndRun(runResult.runId, created.id);
    } catch {
      setSaveState('idle');
      setGlobalError(t('editor.errors.savedButRunFailed'));
    }
  }, onInvalid)();

  const onCloneConfirm = async (clonedName: string) => {
    if (!effectiveId) return;
    try {
      const cloned = await cloneMutation.mutateAsync({ id: effectiveId, name: clonedName });
      setCloneDialogOpen(false);
      onCloneSuccess?.(cloned.id);
    } catch {
      // The dialog shows it.
    }
  };

  const cloneError = cloneMutation.isError ? parseEvalSvcError(cloneMutation.error) : null;

  if (isLoading && isEdit) {
    return (
      <div data-testid="editor-tab" className="flex items-center justify-center py-12 text-gray-400 text-sm">
        {t('editor.loading')}
      </div>
    );
  }

  // The fetch for an existing test case failed and nothing was ever hydrated.
  // Falling through here would render a blank create-STYLE form under an edit
  // URL, and a Save from that state would overwrite the record with
  // DEFAULT_VALUES. Gated on `!existing` so a failed BACKGROUND revalidation
  // (which keeps the cached data) can't replace a form holding live edits.
  if (testCaseId && existingLoadFailed && !existing) {
    return (
      <div
        data-testid="editor-tab"
        role="alert"
        className="m-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
      >
        {t('editor.errors.loadFailed')}
        <button
          type="button"
          onClick={() => void refetchExisting()}
          className="ml-3 cursor-pointer text-red-800 underline focus-visible:outline-2 focus-visible:outline-blue-500"
        >
          {t('editor.retry')}
        </button>
      </div>
    );
  }

  const isBusy =
    isSubmitting ||
    createMutation.isPending ||
    updateMutation.isPending ||
    cloneMutation.isPending ||
    runMutation.isPending;

  // From the value, not from the errors of the form: a refused save sets those anew (eval-svc-ui-928-01).
  // The schema refuses it too. A text eval does not use the field.
  const hasInvalidJson = expectedJson instanceof InvalidJson && !evalTypeIsTextEval(evalType);

  return (
    <form data-testid="editor-tab" onSubmit={(e) => submit(e, save)} noValidate className="space-y-6 max-w-4xl">
      {/* Name */}
      <div className="space-y-1">
        <label htmlFor="name" className="block text-sm font-medium text-gray-700">
          {t('editor.labels.name')} <span className="text-red-500" aria-hidden="true">*</span>
        </label>
        <input
          id="name"
          type="text"
          placeholder={t('editor.placeholders.name')}
          disabled={isBusy}
          aria-required="true"
          aria-invalid={Boolean(errors.name)}
          className={[
            'w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500',
            errors.name ? 'border-red-500' : 'border-gray-300',
          ].join(' ')}
          {...register('name')}
        />
        <FieldError message={translateFieldError(t, errors.name?.message)} />
      </div>

      {/* Description */}
      <div className="space-y-1">
        <label htmlFor="description" className="block text-sm font-medium text-gray-700">
          {t('editor.labels.description')}
        </label>
        <textarea
          id="description"
          rows={2}
          disabled={isBusy}
          placeholder={t('editor.placeholders.description')}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          {...register('description')}
        />
        <FieldError message={translateFieldError(t, errors.description?.message)} />
      </div>

      {/* System Prompt */}
      <div className="space-y-1">
        <label htmlFor="systemPrompt" className="block text-sm font-medium text-gray-700">
          {t('editor.labels.systemPrompt')} <span className="text-red-500" aria-hidden="true">*</span>
        </label>
        <textarea
          id="systemPrompt"
          rows={5}
          disabled={isBusy}
          placeholder={t('editor.placeholders.systemPrompt')}
          aria-required="true"
          aria-invalid={Boolean(errors.systemPrompt)}
          className={[
            'w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500',
            errors.systemPrompt ? 'border-red-500' : 'border-gray-300',
          ].join(' ')}
          {...register('systemPrompt')}
        />
        <FieldError message={translateFieldError(t, errors.systemPrompt?.message)} />
      </div>

      {/* User Prompt */}
      <div className="space-y-1">
        <label htmlFor="userPrompt" className="block text-sm font-medium text-gray-700">
          {t('editor.labels.userPrompt')} <span className="text-red-500" aria-hidden="true">*</span>
        </label>
        <textarea
          id="userPrompt"
          rows={5}
          disabled={isBusy}
          placeholder={t('editor.placeholders.userPrompt')}
          aria-required="true"
          aria-invalid={Boolean(errors.userPrompt)}
          className={[
            'w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500',
            errors.userPrompt ? 'border-red-500' : 'border-gray-300',
          ].join(' ')}
          {...register('userPrompt')}
        />
        <FieldError message={translateFieldError(t, errors.userPrompt?.message)} />
      </div>

      {/* Eval Type */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-700">
          {t('editor.labels.evalType')} <span className="text-red-500" aria-hidden="true">*</span>
        </label>
        <Controller
          name="evalType"
          control={control}
          render={({ field }) => (
            <EvalTypePicker
              value={field.value}
              onChange={(next) => {
                field.onChange(next);
                if (!evalTypeIsTextEval(next)) {
                  setValue('outputFormat', EvalOutputFormatENUM.JSON, {
                    shouldValidate: true,
                    shouldDirty: true,
                  });
                }
              }}
              disabled={isBusy}
            />
          )}
        />
      </div>

      {/* Input Data */}
      <InputDataField
        value={inputDataValue}
        onChange={(v) => setValue('inputData', v, { shouldValidate: true, shouldDirty: true })}
        error={translateFieldError(t, errors.inputData?.message)}
        disabled={isBusy}
      />

      {/* Image Attachments */}
      <AttachmentsField
        value={attachmentsValue}
        onChange={(next) => setValue('attachments', next, { shouldValidate: true, shouldDirty: true })}
        error={translateFieldError(t, errors.attachments?.message)}
        disabled={isBusy}
      />

      {/* Expected JSON — conditional (hidden for text evals) */}
      <ExpectedJsonField
        control={control}
        errors={errors}
        evalType={evalType}
        disabled={isBusy}
      />

      {/* Expected Text (gold reference) — TEXT_CLOSE only */}
      <ExpectedTextField
        register={register}
        errors={errors}
        evalType={evalType}
        disabled={isBusy}
      />

      {/* Output Format, JSON Schema & Sample Output */}
      <OutputContractSection
        control={control}
        register={register}
        setValue={setValue}
        errors={errors}
        evalType={evalType}
        expectedJson={expectedJson}
        disabled={isBusy}
      />

      {/* Eval Prompt — conditional */}
      <EvalPromptField
        register={register}
        errors={errors}
        evalType={evalType}
        disabled={isBusy}
      />

      {/* Models Picker */}
      <Controller
        name="models"
        control={control}
        render={({ field, fieldState }) => (
          <ModelsPicker
            value={field.value}
            onChange={field.onChange}
            error={translateFieldError(t, fieldState.error?.message)}
            disabled={isBusy}
          />
        )}
      />

      {/* Tags */}
      <div className="space-y-1">
        <label htmlFor="tags" className="block text-sm font-medium text-gray-700">
          {t('editor.labels.tags')}
        </label>
        <input
          id="tags"
          type="text"
          disabled={isBusy}
          placeholder={t('editor.placeholders.tags')}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          // Uncontrolled-against-RHF: render the raw local text (preserves
          // trailing comma / cursor) and project the parsed array into the form.
          value={tagsText}
          onChange={(e) => {
            setTagsText(e.target.value);
            const tags = e.target.value
              .split(',')
              .map((tag) => tag.trim())
              .filter(Boolean);
            setValue('tags', tags, { shouldValidate: true, shouldDirty: true });
          }}
        />
      </div>

      {/* Enabled toggle */}
      <div className="flex items-center gap-2">
        <Controller
          name="enabled"
          control={control}
          render={({ field }) => (
            <input
              id="enabled"
              type="checkbox"
              checked={field.value}
              onChange={field.onChange}
              disabled={isBusy}
              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
          )}
        />
        <label htmlFor="enabled" className="text-sm text-gray-700">
          {t('editor.labels.enabled')}
        </label>
      </div>

      {/* Triggers: cron timer + webhook */}
      <TriggersSection
        control={control}
        register={register}
        setValue={setValue}
        errors={errors}
        testCaseId={effectiveId}
        hasWebhookToken={Boolean(existing?.hasWebhookToken)}
        nextScheduledRunAt={existing?.nextScheduledRunAt ?? null}
        disabled={isBusy}
      />

      {/* Advanced: per-test-case judge override */}
      <AdvancedJudgeSection
        control={control}
        setValue={setValue}
        errors={errors}
        evalType={evalType}
        disabled={isBusy}
      />

      {/* Global error */}
      {globalError && (
        <div
          data-testid="global-error"
          className="rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
          role="alert"
        >
          {globalError}
        </div>
      )}

      {/* Footer buttons */}
      <div className="flex items-center gap-3 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isBusy}
            className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:opacity-50"
          >
            {t('editor.buttons.cancel')}
          </button>
        )}

        {isEdit && effectiveId && (
          <button
            type="button"
            onClick={() => {
              cloneMutation.reset();
              setCloneDialogOpen(true);
            }}
            disabled={isBusy || cloneMutation.isPending}
            className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:opacity-50"
          >
            {t('editor.buttons.clone')}
          </button>
        )}

        <button
          type="submit"
          disabled={isBusy || hasInvalidJson}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:opacity-50"
        >
          {t('editor.buttons.save')}
        </button>

        <button
          type="button"
          onClick={(e) => submit(e, saveAndRun)}
          disabled={isBusy || hasInvalidJson}
          className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:opacity-50"
        >
          {t('editor.buttons.saveAndRun')}
        </button>

        <SaveStatusPill saveState={saveState} isDirty={isDirty} />
      </div>

      <CloneDialog
        open={cloneDialogOpen}
        onOpenChange={(open) => {
          cloneMutation.reset();
          setCloneDialogOpen(open);
        }}
        // The CURRENT form name, not `existing.name`: after an in-session
        // create the Clone button appears but useTestCase is keyed on the
        // testCaseId PROP (undefined in create mode), so `existing` is never
        // fetched and the prefill degraded to a bare "Copy of".
        defaultName={t('cloneDialog.copyOfPrefix', {
          name: nameValue?.trim() || existing?.name || '',
        }).trim()}
        pending={cloneMutation.isPending}
        error={cloneError && (cloneError.status !== null && cloneError.status < 500 ? cloneError.message : t('editor.errors.cloneFailed'))}
        onEdit={cloneMutation.reset}
        onConfirm={onCloneConfirm}
      />
    </form>
  );
}

function SaveStatusPill({
  saveState,
  isDirty,
}: {
  saveState: 'idle' | 'saving' | 'saved';
  isDirty: boolean;
}) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  // Saving / Saved take precedence over the dirty flag — RHF clears isDirty
  // synchronously on reset, but we want the user to see "Saved" briefly.
  let text: string | null = null;
  let className = '';
  if (saveState === 'saving') {
    text = t('editor.status.saving');
    className = 'text-gray-500';
  } else if (saveState === 'saved') {
    text = t('editor.status.saved');
    className = 'text-green-600';
  } else if (isDirty) {
    text = t('editor.status.unsaved');
    className = 'text-amber-600';
  }
  if (!text) return null;
  return (
    <span
      role="status"
      aria-live="polite"
      className={['text-xs font-medium', className].join(' ')}
      data-testid="save-status"
    >
      {text}
    </span>
  );
}
