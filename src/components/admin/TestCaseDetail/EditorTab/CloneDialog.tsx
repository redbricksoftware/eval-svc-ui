import React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useTranslation } from 'react-i18next';
import { EVAL_SVC_I18N_NS } from '../../../../i18n';

export interface CloneDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultName: string;
  pending?: boolean;
  /** Why the last attempt failed. */
  error?: string | null;
  /** The name was changed, so `error` is of the past. */
  onEdit?: () => void;
  onConfirm: (name: string) => void;
}

/** As eval-svc has it. */
const MAX_NAME_LENGTH = 200;

/**
 * Inline rename dialog for cloning a test case. Replaces the blocking,
 * untranslatable, unstylable `window.prompt()` previously used. Built on the
 * existing @radix-ui/react-dialog peer dependency for focus trapping + a11y.
 */
export function CloneDialog({
  open,
  onOpenChange,
  defaultName,
  pending,
  error,
  onEdit,
  onConfirm,
}: CloneDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
        {/* Remount the body whenever the dialog (re)opens so its local field
            state resets to defaultName without a set-state-in-effect. */}
        {open && (
          <CloneDialogBody
            key={defaultName}
            defaultName={defaultName}
            pending={pending}
            error={error}
            onEdit={onEdit}
            onConfirm={onConfirm}
          />
        )}
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function CloneDialogBody({
  defaultName,
  pending,
  error,
  onEdit,
  onConfirm,
}: Pick<CloneDialogProps, 'defaultName' | 'pending' | 'error' | 'onEdit' | 'onConfirm'>) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  const [name, setName] = React.useState(defaultName.slice(0, MAX_NAME_LENGTH));

  const trimmed = name.trim();
  const canConfirm = trimmed.length > 0 && !pending;

  const handleConfirm = () => {
    if (canConfirm) onConfirm(trimmed);
  };

  return (
    <Dialog.Content
      className="fixed left-1/2 top-1/2 z-50 w-[28rem] max-w-[90vw] -translate-x-1/2 -translate-y-1/2 rounded-lg bg-white p-6 shadow-xl focus:outline-none"
    >
      <Dialog.Title className="text-lg font-semibold text-gray-900">
        {t('cloneDialog.title')}
      </Dialog.Title>
      <Dialog.Description className="mt-1 text-sm text-gray-500">
        {t('cloneDialog.description')}
      </Dialog.Description>

      <div className="mt-4 space-y-1">
        <label
          htmlFor="clone-name"
          className="block text-sm font-medium text-gray-700"
        >
          {t('cloneDialog.nameLabel')}
        </label>
        <input
          id="clone-name"
          data-testid="clone-name-input"
          type="text"
          autoFocus
          value={name}
          maxLength={MAX_NAME_LENGTH}
          aria-invalid={Boolean(error)}
          onChange={(e) => {
            setName(e.target.value);
            onEdit?.();
          }}
          onKeyDown={(e) => {
            // Only here: on Cancel, Enter presses Cancel.
            if (e.key === 'Enter') {
              e.preventDefault();
              handleConfirm();
            }
          }}
          disabled={pending}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
      </div>

      <div className="mt-6 flex justify-end gap-3">
        <Dialog.Close asChild>
          <button
            type="button"
            data-testid="clone-cancel"
            disabled={pending}
            className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:opacity-50"
          >
            {t('cloneDialog.cancel')}
          </button>
        </Dialog.Close>
        <button
          type="button"
          data-testid="clone-confirm"
          onClick={handleConfirm}
          disabled={!canConfirm}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:opacity-50"
        >
          {t('cloneDialog.confirm')}
        </button>
      </div>
    </Dialog.Content>
  );
}
