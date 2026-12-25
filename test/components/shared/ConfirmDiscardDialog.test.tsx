import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ConfirmDiscardDialog } from '../../../src/components/shared/ConfirmDiscardDialog';

describe('ConfirmDiscardDialog', () => {
  it('calls onConfirm when Discard is clicked and onOpenChange(false) when Cancel is clicked', () => {
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <ConfirmDiscardDialog
        open
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
      />,
    );

    fireEvent.click(screen.getByTestId('discard-confirm'));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('discard-cancel'));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('stacks dialog content (z-50) above the backdrop overlay (z-40)', () => {
    render(
      <ConfirmDiscardDialog
        open
        onOpenChange={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );

    const dialog = screen.getByRole('dialog');
    const overlay = document.body.querySelector('.fixed.inset-0');
    expect(overlay).not.toBeNull();
    expect(overlay).toHaveClass('z-40');
    expect(dialog).toHaveClass('z-50');
  });
});
