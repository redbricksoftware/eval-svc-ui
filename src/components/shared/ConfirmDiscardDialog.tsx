import * as Dialog from '@radix-ui/react-dialog';
import { useTranslation } from 'react-i18next';
import { EVAL_SVC_I18N_NS } from '../../i18n';

export interface ConfirmDiscardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

/**
 * "You have unsaved changes" confirmation for IN-APP navigation, which
 * `beforeunload` never sees (it only fires on a real document unload).
 *
 * Built on the same @radix-ui/react-dialog peer as CloneDialog rather than
 * `window.confirm` — the native prompt is blocking, untranslatable and
 * unstylable, the same reasons the clone flow moved off `window.prompt`.
 */
export function ConfirmDiscardDialog({
  open,
  onOpenChange,
  onConfirm,
}: ConfirmDiscardDialogProps) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[28rem] max-w-[90vw] -translate-x-1/2 -translate-y-1/2 rounded-lg bg-white p-6 shadow-xl focus:outline-none">
          <Dialog.Title className="text-lg font-semibold text-gray-900">
            {t('discardDialog.title')}
          </Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-gray-500">
            {t('discardDialog.description')}
          </Dialog.Description>

          <div className="mt-6 flex justify-end gap-3">
            <Dialog.Close asChild>
              <button
                type="button"
                data-testid="discard-cancel"
                autoFocus
                className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-500"
              >
                {t('discardDialog.cancel')}
              </button>
            </Dialog.Close>
            <button
              type="button"
              data-testid="discard-confirm"
              onClick={onConfirm}
              className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-blue-500"
            >
              {t('discardDialog.confirm')}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
