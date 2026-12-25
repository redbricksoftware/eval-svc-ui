import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CloneDialog } from '../../../../../src/components/admin/TestCaseDetail/EditorTab/CloneDialog';

// Covers the edge logic that previously had no dedicated test (finding 01-F3):
// the trimmed-non-empty confirm gate, Enter-to-confirm, and the defaultName-keyed
// remount that resets the input on reopen.
describe('CloneDialog', () => {
  function renderDialog(props?: Partial<React.ComponentProps<typeof CloneDialog>>) {
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();
    const utils = render(
      <CloneDialog
        open
        onOpenChange={onOpenChange}
        defaultName="Original (copy)"
        onConfirm={onConfirm}
        {...props}
      />,
    );
    return { ...utils, onConfirm, onOpenChange };
  }

  it('pre-fills the input with defaultName', () => {
    renderDialog();
    expect(screen.getByTestId('clone-name-input')).toHaveValue('Original (copy)');
  });

  it('disables Confirm when the name is empty or whitespace-only', () => {
    renderDialog();
    const input = screen.getByTestId('clone-name-input');
    const confirm = screen.getByTestId('clone-confirm');

    fireEvent.change(input, { target: { value: '' } });
    expect(confirm).toBeDisabled();

    fireEvent.change(input, { target: { value: '   ' } });
    expect(confirm).toBeDisabled();

    fireEvent.change(input, { target: { value: 'New name' } });
    expect(confirm).not.toBeDisabled();
  });

  it('confirms with the trimmed name when Confirm is clicked', () => {
    const { onConfirm } = renderDialog();
    fireEvent.change(screen.getByTestId('clone-name-input'), { target: { value: '  Trimmed  ' } });
    fireEvent.click(screen.getByTestId('clone-confirm'));
    expect(onConfirm).toHaveBeenCalledWith('Trimmed');
  });

  it('submits the trimmed value on Enter', () => {
    const { onConfirm } = renderDialog();
    const input = screen.getByTestId('clone-name-input');
    fireEvent.change(input, { target: { value: '  Via Enter  ' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onConfirm).toHaveBeenCalledWith('Via Enter');
  });

  it('does NOT confirm on Enter when the name is empty', () => {
    const { onConfirm } = renderDialog();
    fireEvent.change(screen.getByTestId('clone-name-input'), { target: { value: '   ' } });
    fireEvent.keyDown(screen.getByTestId('clone-name-input'), { key: 'Enter' });
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('resets the input to the new defaultName when reopened (defaultName-keyed remount)', () => {
    const { rerender } = renderDialog({ defaultName: 'First (copy)' });
    const input = screen.getByTestId('clone-name-input');
    expect(input).toHaveValue('First (copy)');

    // User edits, then closes without confirming.
    fireEvent.change(input, { target: { value: 'edited but abandoned' } });
    rerender(
      <CloneDialog open={false} onOpenChange={vi.fn()} defaultName="First (copy)" onConfirm={vi.fn()} />,
    );

    // Reopen for a DIFFERENT test case — the key={defaultName} remount must reset
    // the field to the new default, not retain the abandoned edit.
    rerender(
      <CloneDialog open onOpenChange={vi.fn()} defaultName="Second (copy)" onConfirm={vi.fn()} />,
    );
    expect(screen.getByTestId('clone-name-input')).toHaveValue('Second (copy)');
  });

  it('does not clone on Enter on Cancel (eval-svc-ui-001-04)', () => {
    const { onConfirm } = renderDialog();
    fireEvent.keyDown(screen.getByTestId('clone-cancel'), { key: 'Enter' });
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('shows why it failed, until the name is changed, and takes no name eval-svc refuses (eval-svc-ui-001-08)', () => {
    const onEdit = vi.fn();
    renderDialog({ error: 'That name is taken', onEdit, defaultName: 'x'.repeat(210) });
    expect(screen.getByRole('alert')).toHaveTextContent('That name is taken');
    const input = screen.getByTestId('clone-name-input');
    expect(input).toHaveValue('x'.repeat(200));
    expect(input).toHaveAttribute('maxlength', '200');
    fireEvent.change(input, { target: { value: 'Another' } });
    expect(onEdit).toHaveBeenCalled();
  });

  it('stacks dialog content (z-50) above the backdrop overlay (z-40)', () => {
    renderDialog();
    const dialog = screen.getByRole('dialog');
    const overlay = document.body.querySelector('.fixed.inset-0');
    expect(overlay).not.toBeNull();
    expect(overlay).toHaveClass('z-40');
    expect(dialog).toHaveClass('z-50');
  });
});
