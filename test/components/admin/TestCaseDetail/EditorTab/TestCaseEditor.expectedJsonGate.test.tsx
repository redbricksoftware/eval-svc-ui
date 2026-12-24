import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../../../../setup';
import { makeWrapper } from '../../../../test-utils';
import { TestCaseEditor } from '../../../../../src/components/admin/TestCaseDetail/EditorTab/TestCaseEditor';
import { EvalTypeENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-type.enum';
import { EvalProviderENUM } from '@redbricksoftware/eval-svc-shared-dto/enums/eval-provider.enum';
import { baseUrl } from '../../../../msw-handlers';

// CodeMirror's contenteditable is not reliably editable under jsdom (its
// measurement APIs throw), so swap the leaf JsonEditor for a plain textarea —
// the same seam ExpectedJsonField.test.tsx uses. This drives the REAL
// ExpectedJsonEditor.onChange → JSON.parse → setError('expectedJson') path and
// lets us assert TestCaseEditor's hasBlockingFieldError Save gate deterministically.
// Isolated in its own file so the mock doesn't perturb the many TestCaseEditor
// tests that render the real editor.
vi.mock('../../../../../src/components/shared/JsonEditor', () => ({
  JsonEditor: ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
    <textarea data-testid="json-editor" value={value} onChange={(e) => onChange(e.target.value)} />
  ),
}));

const catalogResponse = {
  providers: [
    {
      provider: EvalProviderENUM.ANTHROPIC,
      configured: true,
      models: [{ modelId: 'claude-3-5-sonnet', label: 'Claude 3.5 Sonnet' }],
    },
  ],
};

// A hydrated JSON_EXACT case: a JSON eval type (so the Expected JSON editor is
// visible) that is otherwise valid, so both actions start ENABLED.
const existingJsonCase = {
  id: 'tc-1',
  name: 'existing',
  description: null,
  systemPrompt: 'sys',
  userPrompt: 'usr',
  inputData: '',
  evalType: EvalTypeENUM.JSON_EXACT,
  expectedJson: { foo: 'bar' },
  expectedText: null,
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

// testcaseedit-1-3: hasBlockingFieldError disables BOTH submit buttons whenever
// errors.expectedJson is set — the sole client-side defense against submitting
// unparseable expectedJson (z.unknown() passes the resolver). This behavior had
// no test.
describe('TestCaseEditor — invalid-JSON Save gate (testcaseedit-1-3)', () => {
  it('disables Save and Save & Run when expectedJson is unparseable, and re-enables when valid', async () => {
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
      http.get(`${baseUrl}/test-cases/tc-1`, () => HttpResponse.json(existingJsonCase)),
    );
    render(
      <TestCaseEditor testCaseId="tc-1" mode="edit" onSaveAndRun={vi.fn()} />,
      { wrapper: makeWrapper() },
    );

    await screen.findByDisplayValue('existing');
    const editor = screen.getByTestId('json-editor');
    const saveBtn = screen.getByRole('button', { name: 'Save' });
    const saveRunBtn = screen.getByRole('button', { name: 'Save & Run' });

    // Control: valid hydrated JSON → both actions enabled.
    expect(saveBtn).not.toBeDisabled();
    expect(saveRunBtn).not.toBeDisabled();

    // Type unparseable JSON → the editor sets a manual expectedJson error →
    // hasBlockingFieldError gates BOTH primary actions.
    fireEvent.change(editor, { target: { value: '{ not json' } });
    await waitFor(() => expect(saveBtn).toBeDisabled());
    expect(saveRunBtn).toBeDisabled();
    // The blocking error is the invalid-JSON one, surfaced to the user.
    expect(screen.getByText('Invalid JSON — fix before saving')).toBeTruthy();

    // Fix it → the error clears → both actions enabled again.
    fireEvent.change(editor, { target: { value: '{"ok":true}' } });
    await waitFor(() => expect(saveBtn).not.toBeDisabled());
    expect(saveRunBtn).not.toBeDisabled();
  });

  it('keeps the text through a visit to a text eval, and blocks Save again for text that is no JSON (eval-svc-ui-001-07)', async () => {
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
      http.get(`${baseUrl}/test-cases/tc-1`, () => HttpResponse.json(existingJsonCase)),
    );
    render(<TestCaseEditor testCaseId="tc-1" mode="edit" onSaveAndRun={vi.fn()} />, { wrapper: makeWrapper() });
    await screen.findByDisplayValue('existing');
    const visitRubric = async () => {
      fireEvent.click(screen.getByRole('radio', { name: /^Rubric:/i }));
      await waitFor(() => expect(screen.queryByTestId('json-editor')).toBeNull());
      expect(screen.getByRole('button', { name: 'Save' })).not.toBeDisabled();
      fireEvent.click(screen.getByRole('radio', { name: /^JSON Exact:/i }));
      return screen.findByTestId('json-editor');
    };

    expect(JSON.parse(((await visitRubric()) as HTMLTextAreaElement).value)).toEqual({ foo: 'bar' });
    expect(screen.getByRole('button', { name: 'Save' })).not.toBeDisabled();

    fireEvent.change(screen.getByTestId('json-editor'), { target: { value: '{ not json' } });
    expect(await visitRubric()).toHaveValue('{ not json');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled());
  });

  it('stays blocked after a save that was refused for something else (eval-svc-ui-928-01)', async () => {
    const saves: unknown[] = [];
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
      http.get(`${baseUrl}/test-cases/tc-1`, () => HttpResponse.json(existingJsonCase)),
      http.patch(`${baseUrl}/test-cases/tc-1`, async ({ request }) => {
        saves.push(await request.json());
        return HttpResponse.json(existingJsonCase);
      }),
    );
    render(<TestCaseEditor testCaseId="tc-1" mode="edit" onSaveAndRun={vi.fn()} />, { wrapper: makeWrapper() });
    const name = await screen.findByDisplayValue('existing');
    const save = screen.getByRole('button', { name: 'Save' });

    fireEvent.change(name, { target: { value: '' } });
    fireEvent.click(save);
    await waitFor(() => expect(name).toHaveAttribute('aria-invalid', 'true'));
    fireEvent.change(screen.getByTestId('json-editor'), { target: { value: '{ not json' } });
    fireEvent.change(name, { target: { value: 'named' } });
    await waitFor(() => expect(name).toHaveAttribute('aria-invalid', 'false'));
    expect(save).toBeDisabled();
    expect(screen.getByText('Invalid JSON — fix before saving')).toBeInTheDocument();

    // Whatever sends the form, text that is no JSON is not saved.
    fireEvent.submit(screen.getByTestId('editor-tab'));
    await waitFor(() => expect(screen.getByText('Invalid JSON — fix before saving')).toBeInTheDocument());
    fireEvent.submit(screen.getByTestId('editor-tab'));
    expect(save).toBeDisabled();
    fireEvent.change(screen.getByTestId('json-editor'), { target: { value: '"a text"' } });
    await waitFor(() => expect(save).not.toBeDisabled());
    fireEvent.click(save);
    await waitFor(() => expect(saves).toEqual([expect.objectContaining({ name: 'named', expectedJson: 'a text' })]));
    expect(screen.getByTestId('json-editor')).toHaveValue('"a text"');
  });

  it('two clicks before the button is off save, and run, once (eval-svc-ui-928-03)', async () => {
    let creates = 0;
    let runs = 0;
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
      http.get(`${baseUrl}/test-cases/tc-1`, () => HttpResponse.json(existingJsonCase)),
      http.patch(`${baseUrl}/test-cases/tc-1`, () => { creates += 1; return HttpResponse.json(existingJsonCase); }),
      http.post(`${baseUrl}/test-cases/tc-1/run`, () => { runs += 1; return HttpResponse.json({ runId: `r${runs}` }); }),
    );
    const onSaveAndRun = vi.fn();
    render(<TestCaseEditor testCaseId="tc-1" mode="edit" onSaveAndRun={onSaveAndRun} />, { wrapper: makeWrapper() });
    await screen.findByDisplayValue('existing');
    const button = screen.getByRole('button', { name: 'Save & Run' });
    act(() => { button.click(); button.click(); });
    await waitFor(() => expect(onSaveAndRun).toHaveBeenCalled());
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect([creates, runs]).toEqual([1, 1]);
    act(() => button.click());
    await waitFor(() => expect(runs).toBe(2));
  });

  it('leaves no timer behind when the page goes right after a save', async () => {
    server.use(
      http.get(`${baseUrl}/catalog/models`, () => HttpResponse.json(catalogResponse)),
      http.get(`${baseUrl}/test-cases/tc-1`, () => HttpResponse.json(existingJsonCase)),
      http.patch(`${baseUrl}/test-cases/tc-1`, () => HttpResponse.json(existingJsonCase)),
    );
    const { unmount } = render(<TestCaseEditor testCaseId="tc-1" mode="edit" onSaveAndRun={vi.fn()} />, { wrapper: makeWrapper() });
    fireEvent.change(await screen.findByDisplayValue('existing'), { target: { value: 'renamed' } });
    const set = vi.spyOn(globalThis, 'setTimeout');
    const clear = vi.spyOn(globalThis, 'clearTimeout');
    try {
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
      const revert = await waitFor(() => {
        const call = set.mock.calls.findIndex(([, ms]) => ms === 2000);
        expect(call).toBeGreaterThanOrEqual(0);
        return set.mock.results[call]!.value as unknown;
      });
      expect(clear.mock.calls.flat()).not.toContain(revert);
      unmount();
      expect(clear.mock.calls.flat()).toContain(revert);
    } finally {
      set.mockRestore();
      clear.mockRestore();
    }
  });
});
