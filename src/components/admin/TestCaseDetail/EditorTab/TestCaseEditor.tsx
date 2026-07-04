import React, { useEffect, useRef } from 'react';
import { useForm, Controller, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { EvalTypeENUM } from '@kineticflux/shared-dto/enums/eval-type.enum';
import { useTestCase } from '../../../../hooks/useTestCase';
import { useCreateTestCase } from '../../../../hooks/useCreateTestCase';
import { useUpdateTestCase } from '../../../../hooks/useUpdateTestCase';
import { useCloneTestCase } from '../../../../hooks/useCloneTestCase';
import { useRerunRun } from '../../../../hooks/useRerunRun';
import { parseEvalSvcError } from '../../../../errors/parseEvalSvcError';
import { CloneDialog } from './CloneDialog';
import {
  testCaseEditSchema,
  evalTypeIsTextEval,
  evalTypeShowsEvalPrompt,
  type TestCaseEditForm,
} from './test-case-zod-schema';
import { EvalTypePicker } from './EvalTypePicker';
import { ExpectedJsonField } from './ExpectedJsonField';
import { ExpectedTextField } from './ExpectedTextField';
import { EvalPromptField } from './EvalPromptField';
import { ModelsPicker } from './ModelsPicker';
import { InputDataField } from './InputDataField';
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
  expectedJson: null,
  expectedText: null,
  evalPrompt: null,
  models: [],
  tags: [],
  enabled: true,
};

export interface TestCaseEditorProps {
  testCaseId: string | undefined;
  mode: 'create' | 'edit';
  onSaveAndRun: (runId: string, testCaseId: string) => void;
  onCancel?: () => void;
  onCloneSuccess?: (newId: string) => void;
}

export function TestCaseEditor({
  testCaseId,
  mode,
  onSaveAndRun,
  onCancel,
  onCloneSuccess,
}: TestCaseEditorProps) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  // After a successful create, subsequent saves target the created id (edit
  // semantics) so re-clicking Save can't trigger a duplicate-name conflict.
  const [createdId, setCreatedId] = React.useState<string | null>(null);
  const effectiveId = testCaseId ?? createdId ?? undefined;
  const isEdit = (mode === 'edit' && Boolean(testCaseId)) || Boolean(createdId);

  const { data: existing, isLoading } = useTestCase(testCaseId ?? '');

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    setValue,
    setError,
    clearErrors,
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
        expectedJson: existing.expectedJson ?? null,
        expectedText: existing.expectedText ?? null,
        evalPrompt: existing.evalPrompt ?? null,
        models: existing.models ?? [],
        tags: existing.tags ?? [],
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
  const inputDataValue = watch('inputData');

  // ExpectedJsonField hides its editor entirely for text evals (RUBRIC,
  // TEXT_CLOSE), so a non-null expectedJson retained from hydration or an
  // earlier eval-type selection can't be fixed in-place: the schema rejects
  // it and errors.expectedJson permanently disables Save (EVALUI-BUG-001).
  // Clear it the moment evalType becomes a text eval so the hidden field can
  // never dead-end the form. The reverse direction (switching a text eval
  // back to a JSON type) is not symmetric — the schema has no "must be null"
  // rule for expectedText/evalPrompt in JSON modes by design (see
  // test-case-zod-schema.ts), so a stale value there never blocks Save and
  // is intentionally left alone; toDto already drops expectedText for
  // non-TEXT_CLOSE types at submit time.
  useEffect(() => {
    if (evalTypeIsTextEval(evalType)) {
      setValue('expectedJson', null, { shouldValidate: false });
      clearErrors('expectedJson');
    }
  }, [evalType, setValue, clearErrors]);

  const createMutation = useCreateTestCase();
  const updateMutation = useUpdateTestCase();
  const cloneMutation = useCloneTestCase();
  const runMutation = useRerunRun();

  // Tags input is uncontrolled-against-RHF: a local raw string preserves the
  // exact text (trailing comma, whitespace, cursor position) while we project
  // the parsed string[] into the form on each change.
  const [tagsText, setTagsText] = React.useState<string>('');

  // Inline clone dialog (replaces window.prompt — blocking + untranslatable).
  const [cloneDialogOpen, setCloneDialogOpen] = React.useState(false);

  // Save lifecycle for the status pill. `idle` covers both a pristine form
  // and a recently-saved-then-faded state; `dirty` is derived from RHF's
  // isDirty and overrides idle. `saving` and `saved` are explicit transitions.
  const [saveState, setSaveState] = React.useState<'idle' | 'saving' | 'saved'>('idle');
  const [globalError, setGlobalError] = React.useState<string | null>(null);

  // Warn before unload if the form has unsaved changes. Mirrors the web/ flow-editor
  // convention (CLAUDE.md): explicit Save button + beforeunload guard tied to dirty.
  React.useEffect(() => {
    if (!isDirty || saveState === 'saving') return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      // Modern browsers ignore the custom string but require returnValue to be set.
      e.returnValue = t('editor.beforeUnloadPrompt');
      return t('editor.beforeUnloadPrompt');
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty, saveState, t]);

  const applyApiError = (err: unknown, fallbackMsg: string) => {
    const parsed = parseEvalSvcError(err);
    if (parsed.field) {
      setError(parsed.field as keyof TestCaseEditForm, { message: parsed.message });
    } else {
      setGlobalError(parsed.message || fallbackMsg);
    }
  };

  /** Convert form values (null for empty optionals) to DTO shape (undefined for empty optionals). */
  const toDto = (data: TestCaseEditForm) => ({
    ...data,
    description: data.description ?? undefined,
    // EvalPromptField hides itself for programmatic-only JSON modes
    // (evalTypeShowsEvalPrompt === false). A value retained from an earlier
    // judge/RUBRIC/TEXT_CLOSE selection would otherwise be shipped for a test
    // case that doesn't use it — the same hidden-field-retention class as
    // expectedJson (EVALUI-BUG-001) / expectedText, but the schema has no
    // "must be null" rule for evalPrompt in programmatic modes, so nothing
    // blocks the stale value at submit time. Drop it unless the current eval
    // type surfaces the field, mirroring the expectedText treatment below
    // (EVALUI-BUG-003).
    evalPrompt: evalTypeShowsEvalPrompt(data.evalType)
      ? data.evalPrompt ?? undefined
      : undefined,
    expectedJson: data.expectedJson ?? undefined,
    // Only TEXT_CLOSE carries a gold reference; for every other eval type drop
    // any stale value so a type-switch can't ship an expectedText the backend
    // invariant rejects ("expectedText must be null when evalType is X").
    expectedText:
      data.evalType === EvalTypeENUM.TEXT_CLOSE
        ? data.expectedText ?? undefined
        : undefined,
  });

  const onSave = handleSubmit(async (data) => {
    setGlobalError(null);
    setSaveState('saving');
    try {
      if (isEdit && effectiveId) {
        await updateMutation.mutateAsync({ id: effectiveId, dto: toDto(data) });
      } else {
        const created = await createMutation.mutateAsync(toDto(data));
        // Subsequent saves target the created id (edit semantics) so a repeat
        // Save can't conflict on the unique name.
        setCreatedId(created.id);
      }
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
  });

  const onSaveAndRunClick = handleSubmit(async (data) => {
    setGlobalError(null);
    setSaveState('saving');
    if (isEdit && effectiveId) {
      // Existing test case: PATCH then run as two steps so a run failure after a
      // successful save surfaces partial-success messaging instead of the
      // generic "Save & Run failed" (mirrors the create branch below — L14).
      try {
        await updateMutation.mutateAsync({ id: effectiveId, dto: toDto(data) });
      } catch (err) {
        setSaveState('idle');
        applyApiError(err, t('editor.errors.saveAndRunFailed'));
        return;
      }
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
      created = await createMutation.mutateAsync(toDto(data));
      setCreatedId(created.id);
    } catch (err) {
      setSaveState('idle');
      applyApiError(err, t('editor.errors.saveFailed'));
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
  });

  const onCloneConfirm = async (clonedName: string) => {
    if (!effectiveId) return;
    try {
      const cloned = await cloneMutation.mutateAsync({ id: effectiveId, name: clonedName });
      setCloneDialogOpen(false);
      onCloneSuccess?.(cloned.id);
    } catch {
      setGlobalError(t('editor.errors.cloneFailed'));
    }
  };

  if (isLoading && isEdit) {
    return (
      <div data-testid="editor-tab" className="flex items-center justify-center py-12 text-gray-400 text-sm">
        {t('editor.loading')}
      </div>
    );
  }

  const isBusy =
    isSubmitting ||
    createMutation.isPending ||
    updateMutation.isPending ||
    runMutation.isPending;

  // The zod schema types expectedJson as z.unknown(), so an invalid-JSON
  // string would pass the resolver and be submitted raw. ExpectedJsonField
  // sets a manual RHF error on parse failure; gate Save on its absence so the
  // user can't submit unparseable JSON (prod-review HIGH).
  const hasBlockingFieldError = Boolean(errors.expectedJson);

  return (
    <form data-testid="editor-tab" onSubmit={onSave} noValidate className="space-y-6 max-w-4xl">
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
              onChange={field.onChange}
              disabled={isBusy}
            />
          )}
        />
      </div>

      {/* Input Data */}
      <InputDataField
        value={inputDataValue}
        onChange={(v) => setValue('inputData', v, { shouldValidate: true })}
        disabled={isBusy}
      />

      {/* Expected JSON — conditional (hidden for text evals) */}
      <ExpectedJsonField
        control={control}
        errors={errors}
        evalType={evalType}
        disabled={isBusy}
        setError={setError}
        clearErrors={clearErrors}
      />

      {/* Expected Text (gold reference) — TEXT_CLOSE only */}
      <ExpectedTextField
        register={register}
        errors={errors}
        evalType={evalType}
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

      {/* Global error */}
      {globalError && (
        <div className="rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700" role="alert">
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
            onClick={() => setCloneDialogOpen(true)}
            disabled={isBusy || cloneMutation.isPending}
            className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:opacity-50"
          >
            {t('editor.buttons.clone')}
          </button>
        )}

        <button
          type="submit"
          disabled={isBusy || hasBlockingFieldError}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:opacity-50"
        >
          {t('editor.buttons.save')}
        </button>

        <button
          type="button"
          onClick={onSaveAndRunClick}
          disabled={isBusy || hasBlockingFieldError}
          className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:opacity-50"
        >
          {t('editor.buttons.saveAndRun')}
        </button>

        <SaveStatusPill saveState={saveState} isDirty={isDirty} />
      </div>

      <CloneDialog
        open={cloneDialogOpen}
        onOpenChange={setCloneDialogOpen}
        defaultName={t('cloneDialog.copyOfPrefix', { name: existing?.name ?? '' }).trim()}
        pending={cloneMutation.isPending}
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
