import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../../../setup';
import { makeWrapper } from '../../../../test-utils';
import { TestCaseEditor } from '../../../../../src/components/admin/TestCaseDetail/EditorTab/TestCaseEditor';
import { EvalTypeENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-type.enum';
import { EvalProviderENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-provider.enum';
import { baseUrl } from '../../../../msw-handlers';

const catalogResponse = {
  providers: [
    {
      provider: EvalProviderENUM.ANTHROPIC,
      configured: true,
      models: [{ modelId: 'claude-3-5-sonnet', label: 'Claude 3.5 Sonnet' }],
    },
  ],
};

/** The answer to a PATCH: merged as eval-svc does, and refused by the rules of its validateTestCaseInvariants. */
function saved(stored: object, patch: Record<string, unknown>) {
  const next = { ...stored, ...patch } as Record<string, unknown>;
  const isText = next.evalType === EvalTypeENUM.RUBRIC || next.evalType === EvalTypeENUM.TEXT_CLOSE;
  const refuse = (field: string) => HttpResponse.json({ message: `${field} does not fit ${String(next.evalType)}`, field }, { status: 422 });
  if (isText !== ((next.expectedJson ?? null) === null)) return refuse('expectedJson');
  if ((next.evalType === EvalTypeENUM.TEXT_CLOSE) !== ((next.expectedText ?? null) !== null)) return refuse('expectedText');
  return HttpResponse.json(next);
}

describe('TestCaseEditor', () => {
  it('renders all required fields in create mode', () => {
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
    );
    render(
      <TestCaseEditor
        testCaseId={undefined}
        mode="create"
        onSaveAndRun={vi.fn()}
      />,
      { wrapper: makeWrapper() },
    );
    expect(screen.getByLabelText(/name/i)).toBeTruthy();
    expect(screen.getByLabelText(/system prompt/i)).toBeTruthy();
    expect(screen.getByLabelText(/user prompt/i)).toBeTruthy();
    expect(screen.getByText(/Save & Run/i)).toBeTruthy();
  });

  it('shows validation errors when Save is clicked with empty name', async () => {
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
      http.post(`${baseUrl}/test-cases`, () => HttpResponse.json({ id: 'new-id' }, { status: 201 })),
    );
    render(
      <TestCaseEditor
        testCaseId={undefined}
        mode="create"
        onSaveAndRun={vi.fn()}
      />,
      { wrapper: makeWrapper() },
    );
    // Click Save without filling the form
    fireEvent.click(screen.getByText('Save'));
    await waitFor(() => {
      expect(screen.getByText(/Name is required/i)).toBeTruthy();
    });
  });

  it('fills in name and system prompt fields without error', async () => {
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
      http.post(`${baseUrl}/test-cases`, async ({ request }) => {
        const body = await request.json() as Record<string, unknown>;
        return HttpResponse.json({
          id: 'new-id',
          name: body.name,
          evalType: EvalTypeENUM.JSON_REQUIRED_CLOSE,
        }, { status: 201 });
      }),
    );

    render(
      <TestCaseEditor
        testCaseId={undefined}
        mode="create"
        onSaveAndRun={vi.fn()}
      />,
      { wrapper: makeWrapper() },
    );

    // Fill name and prompts
    fireEvent.change(screen.getByLabelText(/^name/i), { target: { value: 'my-test' } });
    fireEvent.change(screen.getByLabelText(/system prompt/i), { target: { value: 'You are an assistant.' } });
    fireEvent.change(screen.getByLabelText(/user prompt/i), { target: { value: 'Extract data.' } });

    // Verify values are accepted (no errors yet since evalPrompt/models missing)
    expect(screen.getByLabelText(/^name/i)).toHaveValue('my-test');
    expect(screen.getByLabelText(/system prompt/i)).toHaveValue('You are an assistant.');
  });

  it('surfaces a field-level error from a 422 response onto the named field', async () => {
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
      http.post(`${baseUrl}/test-cases`, () =>
        HttpResponse.json({ message: 'Name already taken', field: 'name' }, { status: 422 }),
      ),
    );
    render(
      <TestCaseEditor
        testCaseId={undefined}
        mode="create"
        onSaveAndRun={vi.fn()}
      />,
      { wrapper: makeWrapper() },
    );

    // Drive the form to a VALID state (RUBRIC: name + prompts + evalPrompt + a model,
    // no expectedJson) so the POST actually fires and the 422→setError mapping runs.
    // The prior test asserted nothing about the field error (03-F2).
    fireEvent.change(screen.getByLabelText(/^name/i), { target: { value: 'dup-name' } });
    fireEvent.change(screen.getByLabelText(/system prompt/i), { target: { value: 'sys' } });
    fireEvent.change(screen.getByLabelText(/user prompt/i), { target: { value: 'usr' } });
    fireEvent.click(screen.getByRole('radio', { name: /^Rubric:/i }));
    fireEvent.change(screen.getByRole('textbox', { name: /eval prompt/i }), {
      target: { value: 'Grade strictly.' },
    });
    fireEvent.click(screen.getByText('+ Add model'));
    await waitFor(() => {
      fireEvent.click(screen.getByRole('option', { name: /Claude 3\.5 Sonnet/i }));
    });

    fireEvent.click(screen.getByText('Save'));

    // The server's field-level message is mapped onto the name field via RHF setError.
    await screen.findByText('Name already taken');
    expect(screen.getByLabelText(/^name/i)).toHaveAttribute('aria-invalid', 'true');
  });

  it('shows loading state when testCaseId is provided in edit mode', async () => {
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
      http.get(`${baseUrl}/test-cases/abc-123`, () => new Promise(() => {})), // never resolves
    );
    render(
      <TestCaseEditor
        testCaseId="abc-123"
        mode="edit"
        onSaveAndRun={vi.fn()}
      />,
      { wrapper: makeWrapper() },
    );
    await waitFor(() => {
      expect(screen.getByText(/Loading/i)).toBeTruthy();
    });
  });

  it('does not show Clone button in create mode', () => {
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
    );
    render(
      <TestCaseEditor
        testCaseId={undefined}
        mode="create"
        onSaveAndRun={vi.fn()}
      />,
      { wrapper: makeWrapper() },
    );
    expect(screen.queryByText(/Clone/i)).toBeNull();
  });

  describe('Save status pill + beforeunload guard', () => {
    it('does not render the pill while the form is pristine', async () => {
      server.use(
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
      );
      render(
        <TestCaseEditor
          testCaseId={undefined}
          mode="create"
          onSaveAndRun={vi.fn()}
        />,
        { wrapper: makeWrapper() },
      );
      expect(screen.queryByTestId('save-status')).toBeNull();
    });

    it('shows "Unsaved changes" once any field is edited', async () => {
      server.use(
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
      );
      render(
        <TestCaseEditor
          testCaseId={undefined}
          mode="create"
          onSaveAndRun={vi.fn()}
        />,
        { wrapper: makeWrapper() },
      );
      await userEvent.type(screen.getByLabelText(/^name/i), 'a');
      await screen.findByText('Unsaved changes');
    });

    it('flips to "Saving…" during PATCH and "Saved" on success (edit mode)', async () => {
      // Edit mode against a fully-populated test case — modifying a single
      // field gives us a valid-but-dirty form so RHF actually runs the submit
      // handler (create mode requires too many fields for a happy-path test).
      const existing = {
        id: 'tc-1',
        name: 'existing',
        description: null,
        systemPrompt: 'sys',
        userPrompt: 'usr',
        inputData: '',
        evalType: EvalTypeENUM.JSON_EXACT,
        expectedJson: { foo: 'bar' },
        evalPrompt: null,
        models: [{ provider: EvalProviderENUM.ANTHROPIC, modelId: 'claude-3-5-sonnet' }],
        fieldOverrides: null,
        tags: [],
        enabled: true,
        createdBy: null,
        updatedBy: null,
        createdAt: '2026-05-22T00:00:00Z',
        updatedAt: '2026-05-22T00:00:00Z',
      };
      let resolveResponse: ((value: Response) => void) | null = null;
      server.use(
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
        http.get(`${baseUrl}/test-cases/tc-1`, () => HttpResponse.json(existing)),
        http.patch(
          `${baseUrl}/test-cases/tc-1`,
          () => new Promise<Response>((resolve) => { resolveResponse = resolve; }),
        ),
      );
      render(
        <TestCaseEditor
          testCaseId="tc-1"
          mode="edit"
          onSaveAndRun={vi.fn()}
        />,
        { wrapper: makeWrapper() },
      );

      // Wait for the form to hydrate, then make a single field dirty.
      const nameInput = await screen.findByDisplayValue('existing');
      await userEvent.type(nameInput, '-edited');
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));

      // While the PATCH hangs, pill reads "Saving…".
      await screen.findByText('Saving…');
      // Button label stays "Save" — it does not absorb the status.
      expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();

      // Resolve the request. RHF then completes the submit cycle and flips to "Saved".
      act(() => {
        resolveResponse!(
          HttpResponse.json({ ...existing, name: 'existing-edited' }, { status: 200 }),
        );
      });
      await screen.findByText('Saved');
    });

    it('attaches a beforeunload listener once the form is dirty, removes it when pristine', async () => {
      server.use(
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
      );
      const add = vi.spyOn(window, 'addEventListener');
      const remove = vi.spyOn(window, 'removeEventListener');

      const { unmount } = render(
        <TestCaseEditor
          testCaseId={undefined}
          mode="create"
          onSaveAndRun={vi.fn()}
        />,
        { wrapper: makeWrapper() },
      );

      // No listener attached while pristine.
      expect(add.mock.calls.filter((c) => c[0] === 'beforeunload')).toHaveLength(0);

      await userEvent.type(screen.getByLabelText(/^name/i), 'x');
      await waitFor(() =>
        expect(add.mock.calls.filter((c) => c[0] === 'beforeunload').length).toBeGreaterThan(0),
      );

      // Cleanup on unmount detaches the listener.
      unmount();
      expect(remove.mock.calls.filter((c) => c[0] === 'beforeunload').length).toBeGreaterThan(0);

      add.mockRestore();
      remove.mockRestore();
    });
  });

  it('calls onCancel when Cancel button is clicked', () => {
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
    );
    const onCancel = vi.fn();
    render(
      <TestCaseEditor
        testCaseId={undefined}
        mode="create"
        onSaveAndRun={vi.fn()}
        onCancel={onCancel}
      />,
      { wrapper: makeWrapper() },
    );
    fireEvent.click(screen.getByText('Cancel'));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  const existingTestCase = {
    id: 'tc-1',
    name: 'existing',
    description: null,
    systemPrompt: 'sys',
    userPrompt: 'usr',
    inputData: '',
    evalType: EvalTypeENUM.JSON_EXACT,
    expectedJson: { foo: 'bar' },
    evalPrompt: null,
    models: [{ provider: EvalProviderENUM.ANTHROPIC, modelId: 'claude-3-5-sonnet' }],
    fieldOverrides: null,
    tags: [],
    enabled: true,
    createdBy: null,
    updatedBy: null,
    createdAt: '2026-05-22T00:00:00Z',
    updatedAt: '2026-05-22T00:00:00Z',
  };

  // quality: clone used window.prompt() — blocking, untranslatable, unstylable.
  describe('Clone dialog (replaces window.prompt)', () => {
    it('opens an inline dialog (does not call window.prompt) and clones with the entered name', async () => {
      const promptSpy = vi.spyOn(window, 'prompt');
      let clonedBody: Record<string, unknown> | null = null;
      server.use(
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
        http.get(`${baseUrl}/test-cases/tc-1`, () => HttpResponse.json(existingTestCase)),
        http.post(`${baseUrl}/test-cases/tc-1/clone`, async ({ request }) => {
          clonedBody = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json({ ...existingTestCase, id: 'tc-2', name: clonedBody.name });
        }),
      );
      const onCloneSuccess = vi.fn();
      render(
        <TestCaseEditor
          testCaseId="tc-1"
          mode="edit"
          onSaveAndRun={vi.fn()}
          onCloneSuccess={onCloneSuccess}
        />,
        { wrapper: makeWrapper() },
      );

      await screen.findByDisplayValue('existing');
      fireEvent.click(screen.getByRole('button', { name: 'Clone' }));

      // An inline text input appears (the dialog), prefilled with a copy name.
      const dialogInput = await screen.findByTestId('clone-name-input');
      expect(promptSpy).not.toHaveBeenCalled();

      fireEvent.change(dialogInput, { target: { value: 'My Clone' } });
      fireEvent.click(screen.getByTestId('clone-confirm'));

      await waitFor(() => expect(onCloneSuccess).toHaveBeenCalledWith('tc-2'));
      expect(clonedBody).toEqual({ name: 'My Clone' });
      promptSpy.mockRestore();
    });

    // EVALUI-XUX-003: the prefilled name used to be a naked English template
    // literal (`Copy of ${name}`) bypassing i18n entirely; it must now route
    // through t('cloneDialog.copyOfPrefix', { name }).
    it('prefills the dialog with an i18n-driven "Copy of <name>" default', async () => {
      server.use(
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
        http.get(`${baseUrl}/test-cases/tc-1`, () => HttpResponse.json(existingTestCase)),
      );
      render(
        <TestCaseEditor testCaseId="tc-1" mode="edit" onSaveAndRun={vi.fn()} />,
        { wrapper: makeWrapper() },
      );
      await screen.findByDisplayValue('existing');
      fireEvent.click(screen.getByRole('button', { name: 'Clone' }));
      const dialogInput = await screen.findByTestId('clone-name-input');
      expect(dialogInput).toHaveValue(`Copy of ${existingTestCase.name}`);
    });

    it('can be dismissed without cloning', async () => {
      const cloneSpy = vi.fn();
      server.use(
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
        http.get(`${baseUrl}/test-cases/tc-1`, () => HttpResponse.json(existingTestCase)),
        http.post(`${baseUrl}/test-cases/tc-1/clone`, () => {
          cloneSpy();
          return HttpResponse.json({ ...existingTestCase, id: 'tc-2' });
        }),
      );
      render(
        <TestCaseEditor testCaseId="tc-1" mode="edit" onSaveAndRun={vi.fn()} />,
        { wrapper: makeWrapper() },
      );
      await screen.findByDisplayValue('existing');
      fireEvent.click(screen.getByRole('button', { name: 'Clone' }));
      await screen.findByTestId('clone-name-input');
      fireEvent.click(screen.getByTestId('clone-cancel'));
      await waitFor(() => expect(screen.queryByTestId('clone-name-input')).toBeNull());
      expect(cloneSpy).not.toHaveBeenCalled();
    });
  });

  // quality: background revalidation produced a new `existing` ref → reset()
  // nuked in-progress edits. Reset must be one-shot (only first hydration).
  it('does not overwrite in-progress edits when the server data revalidates', async () => {
    let serveCount = 0;
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
      http.get(`${baseUrl}/test-cases/tc-1`, () => {
        serveCount += 1;
        // Return a *different object each time* to simulate revalidation.
        return HttpResponse.json({ ...existingTestCase, name: `existing-${serveCount}` });
      }),
    );
    const { rerender } = render(
      <TestCaseEditor testCaseId="tc-1" mode="edit" onSaveAndRun={vi.fn()} />,
      { wrapper: makeWrapper() },
    );

    const nameInput = (await screen.findByDisplayValue('existing-1')) as HTMLInputElement;
    // User edits the name.
    fireEvent.change(nameInput, { target: { value: 'user-typed-name' } });
    expect(nameInput.value).toBe('user-typed-name');

    // Force a re-render (revalidation would produce a new `existing` reference).
    rerender(<TestCaseEditor testCaseId="tc-1" mode="edit" onSaveAndRun={vi.fn()} />);

    // The edit must survive — reset is one-shot, not fired on every new ref.
    await waitFor(() => {
      expect((screen.getByLabelText(/^name/i) as HTMLInputElement).value).toBe('user-typed-name');
    });
  });

  // quality: fully-controlled tags input (value={watch().join()}) re-serialized
  // every keystroke, swallowing a trailing comma and jumping the cursor. An
  // uncontrolled local string should preserve raw input and project on change.
  it('preserves a trailing comma / raw text in the tags input', async () => {
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
    );
    render(
      <TestCaseEditor testCaseId={undefined} mode="create" onSaveAndRun={vi.fn()} />,
      { wrapper: makeWrapper() },
    );
    const tagsInput = screen.getByLabelText(/tags/i) as HTMLInputElement;
    fireEvent.change(tagsInput, { target: { value: 'billing, ' } });
    // The raw text (with trailing comma+space) is preserved, not re-serialized.
    expect(tagsInput.value).toBe('billing, ');
  });

  // L14: edit-mode Save & Run used a single PATCH-then-run mutation, so a run
  // failure showed "Save & Run failed" even when the PATCH succeeded. Edit mode
  // must mirror create mode: a successful save followed by a failed run surfaces
  // the partial-success "savedButRunFailed" copy.
  it('reports savedButRunFailed when the edit-mode save succeeds but the run fails', async () => {
    let patchCount = 0;
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
      http.get(`${baseUrl}/test-cases/tc-1`, () => HttpResponse.json(existingTestCase)),
      http.patch(`${baseUrl}/test-cases/tc-1`, () => {
        patchCount += 1;
        return HttpResponse.json({ ...existingTestCase, name: 'existing-edited' }, { status: 200 });
      }),
      http.post(`${baseUrl}/test-cases/tc-1/run`, () =>
        HttpResponse.json({ message: 'run boom' }, { status: 500 }),
      ),
    );
    render(
      <TestCaseEditor testCaseId="tc-1" mode="edit" onSaveAndRun={vi.fn()} />,
      { wrapper: makeWrapper() },
    );

    const nameInput = await screen.findByDisplayValue('existing');
    await userEvent.type(nameInput, '-edited');
    fireEvent.click(screen.getByText('Save & Run'));

    // The PATCH succeeded, so the partial-success copy must show, NOT the
    // generic "Save & Run failed" copy.
    await screen.findByText(/Test case saved, but the run failed to start/i);
    expect(screen.queryByText(/Save & Run failed\. Please try again\./i)).toBeNull();
    expect(patchCount).toBe(1);
  });

  // quality: onSaveAndRunClick in CREATE mode did POST + PATCH (duplicate write).
  it('does not issue a redundant PATCH after creating in Save & Run (create mode)', async () => {
    let postCount = 0;
    let patchCount = 0;
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
      http.post(`${baseUrl}/test-cases`, async ({ request }) => {
        postCount += 1;
        const body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ ...existingTestCase, id: 'created-1', name: body.name }, { status: 201 });
      }),
      http.patch(`${baseUrl}/test-cases/created-1`, () => {
        patchCount += 1;
        return HttpResponse.json({ ...existingTestCase, id: 'created-1' });
      }),
      http.post(`${baseUrl}/test-cases/created-1/run`, () =>
        HttpResponse.json({ runId: 'run-1' }, { status: 201 }),
      ),
    );
    const onSaveAndRun = vi.fn();
    render(
      <TestCaseEditor testCaseId={undefined} mode="create" onSaveAndRun={onSaveAndRun} />,
      { wrapper: makeWrapper() },
    );

    fireEvent.change(screen.getByLabelText(/^name/i), { target: { value: 'created-name' } });
    fireEvent.change(screen.getByLabelText(/system prompt/i), { target: { value: 'sys' } });
    fireEvent.change(screen.getByLabelText(/user prompt/i), { target: { value: 'usr' } });

    // Switch to RUBRIC (a text eval) so the form needs an evalPrompt + a model but
    // NO expectedJson — this lets the POST genuinely fire instead of being blocked
    // by client-side zod validation (the prior test never selected a model and so
    // the POST silently never ran, making patchCount===0 vacuously true — 03-F3).
    fireEvent.click(screen.getByRole('radio', { name: /^Rubric:/i }));
    fireEvent.change(screen.getByRole('textbox', { name: /eval prompt/i }), {
      target: { value: 'Grade strictly.' },
    });

    // Pick a model via the catalog so models.min(1) passes.
    fireEvent.click(screen.getByText('+ Add model'));
    await waitFor(() => {
      fireEvent.click(screen.getByRole('option', { name: /Claude 3\.5 Sonnet/i }));
    });

    fireEvent.click(screen.getByText('Save & Run'));

    // The POST must genuinely fire exactly once…
    await waitFor(() => expect(postCount).toBe(1), { timeout: 3000 });
    // …and there must be NO redundant PATCH to the just-created resource.
    expect(patchCount).toBe(0);
  });

  // EVALUI-BUG-001: switching a hydrated JSON eval type to a text eval type
  // (RUBRIC/TEXT_CLOSE) retained the old expectedJson value even though its
  // editor is now hidden; the schema rejected the retained value and the
  // resulting errors.expectedJson permanently disabled Save with no visible
  // field to fix it. The fix clears expectedJson the moment evalType becomes
  // a text eval.
  describe('eval-type switch clears a stale hidden expectedJson (EVALUI-BUG-001)', () => {
    it('clears a stale hydrated expectedJson when switching to RUBRIC, so Save is not dead-ended', async () => {
      let patchedBody: Record<string, unknown> | null = null;
      server.use(
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
        http.get(`${baseUrl}/test-cases/tc-1`, () => HttpResponse.json(existingTestCase)),
        http.patch(`${baseUrl}/test-cases/tc-1`, async ({ request }) => {
          patchedBody = (await request.json()) as Record<string, unknown>;
          return saved(existingTestCase, patchedBody);
        }),
      );
      render(
        <TestCaseEditor testCaseId="tc-1" mode="edit" onSaveAndRun={vi.fn()} />,
        { wrapper: makeWrapper() },
      );

      // existingTestCase is JSON_EXACT with expectedJson populated on hydration.
      await screen.findByDisplayValue('existing');
      expect(screen.getByText('Expected JSON')).toBeTruthy();

      // Switch to RUBRIC (a text eval) — the editor for the now-hidden field
      // disappears; the stale hydrated value must not survive underneath it.
      fireEvent.click(screen.getByRole('radio', { name: /^Rubric:/i }));
      await screen.findByText(/Expected JSON does not apply/i);

      // RUBRIC's own required field.
      fireEvent.change(screen.getByRole('textbox', { name: /eval prompt/i }), {
        target: { value: 'Grade strictly.' },
      });

      fireEvent.click(screen.getByRole('button', { name: 'Save' }));

      // Pre-fix: errors.expectedJson would be set and Save would stay disabled
      // forever with no field to fix it. Post-fix: the PATCH genuinely fires,
      // and its body clears the stored expectedJson.
      await waitFor(() => expect(patchedBody).not.toBeNull());
      // An absent field means "leave as it is" to eval-svc, so it must be null.
      expect(patchedBody).toHaveProperty('expectedJson', null);
      expect(screen.queryByText('Expected JSON must be empty for text eval modes')).toBeNull();
      expect(screen.getByRole('button', { name: 'Save' })).not.toBeDisabled();
    });

    it('clears a stale hydrated expectedJson when switching to TEXT_CLOSE, so Save is not dead-ended', async () => {
      let patchedBody: Record<string, unknown> | null = null;
      server.use(
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
        http.get(`${baseUrl}/test-cases/tc-1`, () => HttpResponse.json(existingTestCase)),
        http.patch(`${baseUrl}/test-cases/tc-1`, async ({ request }) => {
          patchedBody = (await request.json()) as Record<string, unknown>;
          return saved(existingTestCase, patchedBody);
        }),
      );
      render(
        <TestCaseEditor testCaseId="tc-1" mode="edit" onSaveAndRun={vi.fn()} />,
        { wrapper: makeWrapper() },
      );

      await screen.findByDisplayValue('existing');

      fireEvent.click(screen.getByRole('radio', { name: /^Text Close:/i }));
      await screen.findByText(/Expected JSON does not apply/i);

      // TEXT_CLOSE's own required field (gold reference); evalPrompt stays optional.
      fireEvent.change(screen.getByLabelText(/^gold reference/i), {
        target: { value: 'Smith, Jane' },
      });

      fireEvent.click(screen.getByRole('button', { name: 'Save' }));

      await waitFor(() => expect(patchedBody).not.toBeNull());
      // An absent field means "leave as it is" to eval-svc, so it must be null.
      expect(patchedBody).toHaveProperty('expectedJson', null);
      expect(screen.queryByText('Expected JSON must be empty for text eval modes')).toBeNull();
      expect(screen.getByRole('button', { name: 'Save' })).not.toBeDisabled();
    });

    it('clears an emptied eval prompt, which eval-svc refuses as a blank string', async () => {
      let patchedBody: Record<string, unknown> | null = null;
      const stored = {
        ...existingTestCase,
        evalType: EvalTypeENUM.TEXT_CLOSE,
        expectedJson: null,
        expectedText: 'gold answer',
        evalPrompt: 'Be lenient.',
      };
      server.use(
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
        http.get(`${baseUrl}/test-cases/tc-1`, () => HttpResponse.json(stored)),
        http.patch(`${baseUrl}/test-cases/tc-1`, async ({ request }) => {
          patchedBody = (await request.json()) as Record<string, unknown>;
          return saved(stored, patchedBody);
        }),
      );
      render(
        <TestCaseEditor testCaseId="tc-1" mode="edit" onSaveAndRun={vi.fn()} />,
        { wrapper: makeWrapper() },
      );
      await screen.findByDisplayValue('existing');
      fireEvent.change(screen.getByRole('textbox', { name: /eval prompt/i }), { target: { value: '' } });
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));

      await waitFor(() => expect(patchedBody).not.toBeNull());
      expect(patchedBody).toMatchObject({ evalPrompt: null, expectedText: 'gold answer' });
    });

    // Symmetric direction: switching a text eval back to a JSON type. Unlike
    // expectedJson, the schema has NO "expectedText must be null" rule for JSON
    // modes (a deliberate design choice — see test-case-zod-schema.ts) because
    // ExpectedTextField hides itself for JSON types (evalTypeRequiresExpectedText)
    // exactly like ExpectedJsonField hides for text evals, but nothing in the
    // schema flags a retained value as invalid. So this direction was never a
    // dead end and is intentionally left untouched by this fix: the stale
    // Gold Reference is silently retained in form state (hidden) and dropped by
    // toUpdateDto at submit time, while the newly-required, newly-VISIBLE Expected
    // JSON field surfaces its own — fixable — required error instead.
    it('does not dead-end on a stale hidden expectedText when switching a text eval back to a JSON eval', async () => {
      const existingTextCloseCase = {
        ...existingTestCase,
        evalType: EvalTypeENUM.TEXT_CLOSE,
        expectedJson: null,
        expectedText: 'gold answer',
      };
      server.use(
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
        http.get(`${baseUrl}/test-cases/tc-1`, () => HttpResponse.json(existingTextCloseCase)),
      );
      render(
        <TestCaseEditor testCaseId="tc-1" mode="edit" onSaveAndRun={vi.fn()} />,
        { wrapper: makeWrapper() },
      );

      await screen.findByDisplayValue('existing');
      expect(screen.getByLabelText(/^gold reference/i)).toHaveValue('gold answer');

      // Switch to a JSON eval type — Expected JSON becomes required again (and
      // its editor reappears, visible/fixable), while Gold Reference is hidden
      // but still holds its stale value underneath.
      fireEvent.click(screen.getByRole('radio', { name: /^JSON Exact:/i }));
      await waitFor(() => expect(screen.queryByLabelText(/^gold reference/i)).toBeNull());

      fireEvent.click(screen.getByRole('button', { name: 'Save' }));

      // The retained expectedText never produces a validation error of its own
      // (no such rule exists for JSON modes) — only the genuinely-required,
      // genuinely-visible Expected JSON field does.
      await screen.findByText('Expected JSON is required for this eval type');
      expect(screen.queryByText('A gold reference is required for Text Close mode')).toBeNull();
    });
  });

  // EVALUI-BUG-003: the EvalPrompt field hides itself for programmatic-only
  // JSON modes (evalTypeShowsEvalPrompt === false), but the save used to forward
  // `evalPrompt` unconditionally. So switching a hydrated judge/RUBRIC/TEXT_CLOSE
  // eval to a programmatic-only type left the now-hidden evalPrompt value in
  // form state and shipped it to the server for a test case that doesn't use it
  // (a stale/misleading persist, or a server rejection if the backend enforces
  // evalPrompt-must-be-null). toUpdateDto must clear evalPrompt for eval types that do
  // not surface the field, mirroring the expectedText treatment.
  describe('eval-type switch drops a stale hidden evalPrompt (EVALUI-BUG-003)', () => {
    it('does not submit a retained evalPrompt after switching a judge eval to a programmatic-only JSON type', async () => {
      const judgeCase = {
        ...existingTestCase,
        evalType: EvalTypeENUM.JSON_REQUIRED_CLOSE,
        expectedJson: { foo: 'bar' },
        evalPrompt: 'Grade the closeness strictly.',
      };
      let patchedBody: Record<string, unknown> | null = null;
      server.use(
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
        http.get(`${baseUrl}/test-cases/tc-1`, () => HttpResponse.json(judgeCase)),
        http.patch(`${baseUrl}/test-cases/tc-1`, async ({ request }) => {
          patchedBody = (await request.json()) as Record<string, unknown>;
          return saved(judgeCase, patchedBody);
        }),
      );
      render(
        <TestCaseEditor testCaseId="tc-1" mode="edit" onSaveAndRun={vi.fn()} />,
        { wrapper: makeWrapper() },
      );

      // Hydrated as a judge type → the EvalPrompt field is visible with the
      // stale value that must not survive a switch to a type that hides it.
      await screen.findByDisplayValue('existing');
      expect(screen.getByRole('textbox', { name: /eval prompt/i })).toHaveValue(
        'Grade the closeness strictly.',
      );

      // Switch to JSON Exact (programmatic-only) → the EvalPrompt field hides,
      // but expectedJson stays required/visible and retains its hydrated value.
      fireEvent.click(screen.getByRole('radio', { name: /^JSON Exact:/i }));
      await waitFor(() =>
        expect(screen.queryByRole('textbox', { name: /eval prompt/i })).toBeNull(),
      );

      fireEvent.click(screen.getByRole('button', { name: 'Save' }));

      // Pre-fix: the retained 'Grade the closeness strictly.' would ship in the
      // PATCH body. Post-fix: toUpdateDto clears evalPrompt for a type that doesn't use
      // it, while the still-applicable expectedJson is retained.
      await waitFor(() => expect(patchedBody).not.toBeNull());
      expect(patchedBody).toHaveProperty('evalPrompt', null);
      expect(patchedBody).toHaveProperty('expectedJson');
    });

    it('still submits evalPrompt for eval types that surface the field (RUBRIC)', async () => {
      const rubricCase = {
        ...existingTestCase,
        evalType: EvalTypeENUM.RUBRIC,
        expectedJson: null,
        evalPrompt: 'Grade against the rubric.',
      };
      let patchedBody: Record<string, unknown> | null = null;
      server.use(
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
        http.get(`${baseUrl}/test-cases/tc-1`, () => HttpResponse.json(rubricCase)),
        http.patch(`${baseUrl}/test-cases/tc-1`, async ({ request }) => {
          patchedBody = (await request.json()) as Record<string, unknown>;
          return saved(rubricCase, patchedBody);
        }),
      );
      render(
        <TestCaseEditor testCaseId="tc-1" mode="edit" onSaveAndRun={vi.fn()} />,
        { wrapper: makeWrapper() },
      );

      const evalPromptInput = await screen.findByRole('textbox', { name: /eval prompt/i });
      // Make the form dirty without changing the (still-applicable) eval type.
      fireEvent.change(evalPromptInput, { target: { value: 'Grade against the rubric, strictly.' } });

      fireEvent.click(screen.getByRole('button', { name: 'Save' }));

      await waitFor(() => expect(patchedBody).not.toBeNull());
      expect(patchedBody).toHaveProperty('evalPrompt', 'Grade against the rubric, strictly.');
    });
  });

  // ─── Roulette 2026-08-10 findings 3-1 … 3-7 ────────────────────────────────

  /** Net beforeunload listeners currently attached (adds minus removes). */
  function netBeforeUnloadListeners(
    add: ReturnType<typeof vi.spyOn>,
    remove: ReturnType<typeof vi.spyOn>,
  ): number {
    const count = (spy: ReturnType<typeof vi.spyOn>) =>
      spy.mock.calls.filter((c) => c[0] === 'beforeunload').length;
    return count(add) - count(remove);
  }

  /**
   * Drive a create-mode form to a valid RUBRIC state (name + prompts +
   * evalPrompt + one model, no expectedJson) so Save actually submits.
   */
  async function fillValidRubricForm(name: string) {
    fireEvent.change(screen.getByLabelText(/^name/i), { target: { value: name } });
    fireEvent.change(screen.getByLabelText(/system prompt/i), { target: { value: 'sys' } });
    fireEvent.change(screen.getByLabelText(/user prompt/i), { target: { value: 'usr' } });
    fireEvent.click(screen.getByRole('radio', { name: /^Rubric:/i }));
    fireEvent.change(screen.getByRole('textbox', { name: /eval prompt/i }), {
      target: { value: 'Grade strictly.' },
    });
    fireEvent.click(screen.getByText('+ Add model'));
    await waitFor(() => {
      fireEvent.click(screen.getByRole('option', { name: /Claude 3\.5 Sonnet/i }));
    });
  }

  // 3-1: the form was never reset after a successful save, so RHF's isDirty
  // stayed true forever — the pill reverted to "Unsaved changes" once the
  // "Saved" window faded and the beforeunload guard kept firing on a form
  // whose every change was already persisted.
  describe('post-save dirty reset (3-1)', () => {
    it('detaches the beforeunload guard after a successful save', async () => {
      server.use(
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
        http.get(`${baseUrl}/test-cases/tc-1`, () => HttpResponse.json(existingTestCase)),
        http.patch(`${baseUrl}/test-cases/tc-1`, () =>
          HttpResponse.json({ ...existingTestCase, name: 'existing-edited' }, { status: 200 }),
        ),
      );
      const add = vi.spyOn(window, 'addEventListener');
      const remove = vi.spyOn(window, 'removeEventListener');

      render(
        <TestCaseEditor testCaseId="tc-1" mode="edit" onSaveAndRun={vi.fn()} />,
        { wrapper: makeWrapper() },
      );

      const nameInput = await screen.findByDisplayValue('existing');
      await userEvent.type(nameInput, '-edited');
      await waitFor(() => expect(netBeforeUnloadListeners(add, remove)).toBe(1));

      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
      await screen.findByText('Saved');

      // The save persisted every change, so the form is clean again and the
      // unload guard must be gone. Pre-fix this stayed at 1 forever.
      await waitFor(() => expect(netBeforeUnloadListeners(add, remove)).toBe(0));

      add.mockRestore();
      remove.mockRestore();
    });
  });

  // 3-2: only { data, isLoading } were read from useTestCase, so a 404/500 in
  // edit mode fell through to a blank create-style form — and saving from
  // there would have overwritten the record with DEFAULT_VALUES.
  describe('edit-mode load failure (3-2)', () => {
    it('renders a load error instead of a blank create-style form', async () => {
      server.use(
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
        http.get(`${baseUrl}/test-cases/tc-1`, () =>
          HttpResponse.json({ message: 'boom' }, { status: 500 }),
        ),
      );
      render(
        <TestCaseEditor testCaseId="tc-1" mode="edit" onSaveAndRun={vi.fn()} />,
        { wrapper: makeWrapper() },
      );

      await screen.findByText(/Couldn't load this test case/i);
      // Critically: no editable form to save from.
      expect(screen.queryByLabelText(/^name/i)).toBeNull();
      expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
    });

    it('hydrates the form when Retry succeeds', async () => {
      let attempt = 0;
      server.use(
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
        http.get(`${baseUrl}/test-cases/tc-1`, () => {
          attempt += 1;
          return attempt === 1
            ? HttpResponse.json({ message: 'boom' }, { status: 500 })
            : HttpResponse.json(existingTestCase);
        }),
      );
      render(
        <TestCaseEditor testCaseId="tc-1" mode="edit" onSaveAndRun={vi.fn()} />,
        { wrapper: makeWrapper() },
      );

      await screen.findByText(/Couldn't load this test case/i);
      fireEvent.click(screen.getByRole('button', { name: /retry/i }));
      await screen.findByDisplayValue('existing');
    });
  });

  // 3-3: in-app navigation (the detail page's Back link, the console's top
  // nav) silently discarded edits because dirty state never left this
  // component. The additive onDirtyChange prop is the host-facing contract.
  describe('dirty-state contract for host navigation blocking (3-3)', () => {
    it('reports dirty state via onDirtyChange and clears it after a successful save', async () => {
      server.use(
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
        http.get(`${baseUrl}/test-cases/tc-1`, () => HttpResponse.json(existingTestCase)),
        http.patch(`${baseUrl}/test-cases/tc-1`, () =>
          HttpResponse.json({ ...existingTestCase, name: 'existing-edited' }, { status: 200 }),
        ),
      );
      const onDirtyChange = vi.fn();
      render(
        <TestCaseEditor
          testCaseId="tc-1"
          mode="edit"
          onSaveAndRun={vi.fn()}
          onDirtyChange={onDirtyChange}
        />,
        { wrapper: makeWrapper() },
      );

      const nameInput = await screen.findByDisplayValue('existing');
      expect(onDirtyChange).toHaveBeenLastCalledWith(false);

      await userEvent.type(nameInput, '-edited');
      await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(true));

      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
      await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(false));
    });

    it('reports clean on unmount so a host blocker cannot stay armed', async () => {
      server.use(
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
      );
      const onDirtyChange = vi.fn();
      const { unmount } = render(
        <TestCaseEditor
          testCaseId={undefined}
          mode="create"
          onSaveAndRun={vi.fn()}
          onDirtyChange={onDirtyChange}
        />,
        { wrapper: makeWrapper() },
      );

      await userEvent.type(screen.getByLabelText(/^name/i), 'x');
      await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(true));

      unmount();
      expect(onDirtyChange).toHaveBeenLastCalledWith(false);
    });
  });

  // 3-4: an unrecognized server field name was setError()'d onto a path no
  // FieldError renders, so the save failed with zero visible feedback.
  describe('unrecognized server field error (3-4)', () => {
    it('falls back to the global banner when the server names a field the form does not render', async () => {
      server.use(
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
        http.get(`${baseUrl}/test-cases/tc-1`, () => HttpResponse.json(existingTestCase)),
        http.patch(`${baseUrl}/test-cases/tc-1`, () =>
          HttpResponse.json(
            { message: 'fieldOverrides is not valid', field: 'fieldOverrides' },
            { status: 422 },
          ),
        ),
      );
      render(
        <TestCaseEditor testCaseId="tc-1" mode="edit" onSaveAndRun={vi.fn()} />,
        { wrapper: makeWrapper() },
      );

      const nameInput = await screen.findByDisplayValue('existing');
      await userEvent.type(nameInput, '-edited');
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));

      const banner = await screen.findByTestId('global-error');
      expect(banner).toHaveTextContent('fieldOverrides is not valid');
    });

    it('still attaches a recognized field name to its field', async () => {
      server.use(
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
        http.get(`${baseUrl}/test-cases/tc-1`, () => HttpResponse.json(existingTestCase)),
        http.patch(`${baseUrl}/test-cases/tc-1`, () =>
          HttpResponse.json({ message: 'Name already taken', field: 'name' }, { status: 422 }),
        ),
      );
      render(
        <TestCaseEditor testCaseId="tc-1" mode="edit" onSaveAndRun={vi.fn()} />,
        { wrapper: makeWrapper() },
      );

      const nameInput = await screen.findByDisplayValue('existing');
      await userEvent.type(nameInput, '-edited');
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));

      await screen.findByText('Name already taken');
      expect(screen.getByLabelText(/^name/i)).toHaveAttribute('aria-invalid', 'true');
      expect(screen.queryByTestId('global-error')).toBeNull();
    });
  });

  // 3-5: after an in-session create the Clone button appears, but `existing`
  // is never fetched (useTestCase is keyed on the testCaseId PROP), so the
  // dialog prefilled a bare "Copy of".
  describe('clone default name after an in-session create (3-5)', () => {
    it('prefills "Copy of <current name>" from the form value', async () => {
      server.use(
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
        http.post(`${baseUrl}/test-cases`, async ({ request }) => {
          const body = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json(
            { ...existingTestCase, id: 'created-1', name: body.name },
            { status: 201 },
          );
        }),
      );
      render(
        <TestCaseEditor testCaseId={undefined} mode="create" onSaveAndRun={vi.fn()} />,
        { wrapper: makeWrapper() },
      );

      await fillValidRubricForm('created-name');
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));

      // Clone only appears once the create resolved and createdId is set.
      const cloneButton = await screen.findByRole('button', { name: 'Clone' });
      fireEvent.click(cloneButton);
      const dialogInput = await screen.findByTestId('clone-name-input');
      expect(dialogInput).toHaveValue('Copy of created-name');
    });
  });

  // 3-6: the guard effect early-returned while saveState === 'saving', so the
  // listener was detached for the whole in-flight request — precisely when the
  // save outcome is unknown and the form is still dirty.
  describe('beforeunload during an in-flight save (3-6)', () => {
    it('keeps the guard attached while the save is in flight', async () => {
      let resolveResponse: ((value: Response) => void) | null = null;
      server.use(
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
        http.get(`${baseUrl}/test-cases/tc-1`, () => HttpResponse.json(existingTestCase)),
        http.patch(
          `${baseUrl}/test-cases/tc-1`,
          () => new Promise<Response>((resolve) => { resolveResponse = resolve; }),
        ),
      );
      const add = vi.spyOn(window, 'addEventListener');
      const remove = vi.spyOn(window, 'removeEventListener');

      render(
        <TestCaseEditor testCaseId="tc-1" mode="edit" onSaveAndRun={vi.fn()} />,
        { wrapper: makeWrapper() },
      );

      const nameInput = await screen.findByDisplayValue('existing');
      await userEvent.type(nameInput, '-edited');
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
      await screen.findByText('Saving…');

      // Pre-fix this was 0: the 'saving' transition ran the cleanup and skipped
      // re-adding, leaving a dirty form unguarded for the whole request.
      expect(netBeforeUnloadListeners(add, remove)).toBe(1);

      act(() => {
        resolveResponse!(
          HttpResponse.json({ ...existingTestCase, name: 'existing-edited' }, { status: 200 }),
        );
      });
      await screen.findByText('Saved');

      add.mockRestore();
      remove.mockRestore();
    });
  });

  // 3-7: the two trickiest create-mode transitions had no coverage.
  describe('create-mode repeat save and partial success (3-7)', () => {
    it('PATCHes the created id on a second Save instead of re-POSTing', async () => {
      let postCount = 0;
      let patchCount = 0;
      server.use(
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
        http.post(`${baseUrl}/test-cases`, async ({ request }) => {
          postCount += 1;
          const body = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json(
            { ...existingTestCase, id: 'created-1', name: body.name },
            { status: 201 },
          );
        }),
        http.patch(`${baseUrl}/test-cases/created-1`, () => {
          patchCount += 1;
          return HttpResponse.json({ ...existingTestCase, id: 'created-1' }, { status: 200 });
        }),
      );
      render(
        <TestCaseEditor testCaseId={undefined} mode="create" onSaveAndRun={vi.fn()} />,
        { wrapper: makeWrapper() },
      );

      await fillValidRubricForm('created-name');
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
      await waitFor(() => expect(postCount).toBe(1));

      // Edit again and save: the second write must target the created id.
      fireEvent.change(screen.getByLabelText(/^name/i), { target: { value: 'created-name-v2' } });
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));

      await waitFor(() => expect(patchCount).toBe(1));
      // No duplicate POST — that would 409 on the unique name.
      expect(postCount).toBe(1);
    });

    it('reports savedButRunFailed when the create succeeds but the run fails', async () => {
      let postCount = 0;
      server.use(
        http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
        http.post(`${baseUrl}/test-cases`, async ({ request }) => {
          postCount += 1;
          const body = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json(
            { ...existingTestCase, id: 'created-1', name: body.name },
            { status: 201 },
          );
        }),
        http.post(`${baseUrl}/test-cases/created-1/run`, () =>
          HttpResponse.json({ message: 'run boom' }, { status: 500 }),
        ),
      );
      const onSaveAndRun = vi.fn();
      render(
        <TestCaseEditor testCaseId={undefined} mode="create" onSaveAndRun={onSaveAndRun} />,
        { wrapper: makeWrapper() },
      );

      await fillValidRubricForm('created-name');
      fireEvent.click(screen.getByRole('button', { name: 'Save & Run' }));

      await screen.findByText(/Test case saved, but the run failed to start/i);
      expect(screen.queryByText(/Save & Run failed\. Please try again\./i)).toBeNull();
      expect(postCount).toBe(1);
      expect(onSaveAndRun).not.toHaveBeenCalled();
    });
  });

  // ─── Roulette 2026-08-15 findings testcaseedit-1-2 / 1-4 / 1-5 ─────────────

  // testcaseedit-1-2: the applyApiError whitelist must be the fields that render
  // an INLINE error, not merely valid schema keys. A schema key with no inline
  // surface (description/inputData/tags/enabled/evalType) must still route to the
  // global banner, or the message is swallowed exactly as before the whitelist.
  it('routes a server error for a schema field with no inline surface to the global banner (testcaseedit-1-2)', async () => {
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
      http.get(`${baseUrl}/test-cases/tc-1`, () => HttpResponse.json(existingTestCase)),
      http.patch(`${baseUrl}/test-cases/tc-1`, () =>
        HttpResponse.json(
          { message: 'Too many tags', field: 'tags' },
          { status: 422 },
        ),
      ),
    );
    render(
      <TestCaseEditor testCaseId="tc-1" mode="edit" onSaveAndRun={vi.fn()} />,
      { wrapper: makeWrapper() },
    );

    const nameInput = await screen.findByDisplayValue('existing');
    await userEvent.type(nameInput, '-edited');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    // 'tags' is a valid schema key but renders no <FieldError>, so a
    // schema-key whitelist would swallow this. It must reach the global banner.
    const banner = await screen.findByTestId('global-error');
    expect(banner).toHaveTextContent('Too many tags');
  });

  // testcaseedit-1-4: the create branch of Save & Run reported the plain
  // "Save failed" copy while the edit branch reported "Save & Run failed" for the
  // SAME action. Both branches must report the Save & Run failure copy.
  it('reports the Save & Run failure copy when create fails during Save & Run (testcaseedit-1-4)', async () => {
    // An empty server message forces the i18n FALLBACK copy to surface, which is
    // exactly the argument the create branch passes to applyApiError.
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
      http.post(`${baseUrl}/test-cases`, () => HttpResponse.json({ message: '' }, { status: 500 })),
    );
    render(
      <TestCaseEditor testCaseId={undefined} mode="create" onSaveAndRun={vi.fn()} />,
      { wrapper: makeWrapper() },
    );

    await fillValidRubricForm('created-name');
    fireEvent.click(screen.getByRole('button', { name: 'Save & Run' }));

    await screen.findByText('Save & Run failed. Please try again.');
    expect(screen.queryByText('Save failed. Please try again.')).toBeNull();
  });

  // testcaseedit-1-5: isBusy omitted cloneMutation.isPending, so Save and
  // Save & Run stayed enabled while a clone was in flight (and the Radix modal
  // can be dismissed mid-clone). isBusy must include the clone pending state.
  it('disables Save and Save & Run while a clone is pending (testcaseedit-1-5)', async () => {
    let resolveClone: ((value: Response) => void) | null = null;
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
      http.get(`${baseUrl}/test-cases/tc-1`, () => HttpResponse.json(existingTestCase)),
      http.post(
        `${baseUrl}/test-cases/tc-1/clone`,
        () => new Promise<Response>((resolve) => { resolveClone = resolve; }),
      ),
    );
    render(
      <TestCaseEditor testCaseId="tc-1" mode="edit" onSaveAndRun={vi.fn()} />,
      { wrapper: makeWrapper() },
    );

    await screen.findByDisplayValue('existing');
    // Hold references BEFORE the modal opens (Radix marks the backdrop
    // aria-hidden); React keeps the same DOM nodes across re-renders.
    const saveBtn = screen.getByRole('button', { name: 'Save' });
    const saveRunBtn = screen.getByRole('button', { name: 'Save & Run' });
    expect(saveBtn).not.toBeDisabled();
    expect(saveRunBtn).not.toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Clone' }));
    const dialogInput = await screen.findByTestId('clone-name-input');
    fireEvent.change(dialogInput, { target: { value: 'My Clone' } });
    fireEvent.click(screen.getByTestId('clone-confirm'));

    await waitFor(() => expect(saveBtn).toBeDisabled());
    expect(saveRunBtn).toBeDisabled();

    // Resolve to avoid a dangling request; the actions re-enable afterwards.
    act(() => {
      resolveClone!(HttpResponse.json({ ...existingTestCase, id: 'tc-2', name: 'My Clone' }));
    });
    await waitFor(() => expect(saveBtn).not.toBeDisabled());
  });

  async function openEditor(stored: object = existingTestCase, props: Partial<React.ComponentProps<typeof TestCaseEditor>> = {}) {
    const patches: Record<string, unknown>[] = [];
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
      http.get(`${baseUrl}/test-cases/tc-1`, () => HttpResponse.json(stored)),
      http.patch(`${baseUrl}/test-cases/tc-1`, async ({ request }) => {
        const patch = (await request.json()) as Record<string, unknown>;
        patches.push(patch);
        return saved(stored, patch);
      }),
    );
    render(<TestCaseEditor testCaseId="tc-1" mode="edit" onSaveAndRun={vi.fn()} {...props} />, { wrapper: makeWrapper() });
    await screen.findByDisplayValue('existing');
    return patches;
  }

  it('clears the gold reference when a text eval becomes a JSON eval, which eval-svc demands (eval-svc-ui-002-02)', async () => {
    const patches = await openEditor({ ...existingTestCase, evalType: EvalTypeENUM.TEXT_CLOSE, expectedText: 'gold' });
    fireEvent.click(screen.getByRole('radio', { name: /^JSON Exact:/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(patches).toHaveLength(1));
    expect(patches[0]).toMatchObject({ expectedText: null, expectedJson: { foo: 'bar' } });
    expect(await screen.findByText(/^Saved/)).toBeInTheDocument();
  });

  it('counts a change of the input data as unsaved (eval-svc-ui-001-06, eval-svc-ui-002-04)', async () => {
    const onDirtyChange = vi.fn();
    await openEditor(existingTestCase, { onDirtyChange });
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
    fireEvent.change(screen.getByRole('textbox', { name: /^input data/i }), { target: { value: 'new data' } });
    await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(true));
  });

  it('says which field is too long to be saved (eval-svc-ui-002-05)', async () => {
    const patches = await openEditor();
    fireEvent.change(screen.getByLabelText(/^description/i), { target: { value: 'd'.repeat(2001) } });
    fireEvent.change(screen.getByRole('textbox', { name: /^input data/i }), { target: { value: 'd'.repeat(50001) } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('The description can have at most 2,000 characters')).toBeInTheDocument();
    expect(screen.getByText('Input data can have at most 50,000 characters')).toBeInTheDocument();
    expect(patches).toHaveLength(0);
  });

  it('says that nothing was saved when the refused field shows no error of its own (eval-svc-ui-002-05)', async () => {
    const patches = await openEditor({ ...existingTestCase, tags: [5] });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByTestId('global-error')).toHaveTextContent('Some values are not valid, so nothing was saved.');
    expect(patches).toHaveLength(0);
  });

  it('shows in the dialog why the copy was not made, and forgets it when opened again (eval-svc-ui-001-08)', async () => {
    await openEditor();
    server.use(http.post(`${baseUrl}/test-cases/tc-1/clone`, () => HttpResponse.json({ message: 'That name is taken' }, { status: 409 })));
    fireEvent.click(screen.getByRole('button', { name: 'Clone' }));
    fireEvent.click(await screen.findByTestId('clone-confirm'));
    expect(await screen.findByRole('alert')).toHaveTextContent('That name is taken');
    expect(screen.getByTestId('clone-name-input')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('clone-cancel'));
    await waitFor(() => expect(screen.queryByTestId('clone-name-input')).toBeNull());
    expect(screen.queryByText('That name is taken')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Clone' }));
    await screen.findByTestId('clone-name-input');
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
