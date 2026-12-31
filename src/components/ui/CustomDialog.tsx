import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { InfoIcon, SuccessIcon, WarningIcon } from '../icons';
import { AlertVariant } from '../../types';
import type { DialogState } from '../../hooks/useDialog';
import { CloseButton, Dialog } from './Dialog';

interface CustomDialogProps extends DialogState {
  onCancel: () => void;
  /** Asked from inside the fullscreen playtest, which sits above every other layer. */
  overPlaytest?: boolean;
}

const LOOK = {
  [AlertVariant.DANGER]: { icon: WarningIcon, tint: 'text-danger', button: 'danger-button' },
  [AlertVariant.WARNING]: { icon: WarningIcon, tint: 'text-warning', button: 'warning-button' },
  [AlertVariant.SUCCESS]: { icon: SuccessIcon, tint: 'text-success', button: 'success-button' },
  [AlertVariant.INFO]: { icon: InfoIcon, tint: 'text-accent', button: 'primary-button' }
};

function CustomDialog({
  isOpen,
  type,
  title,
  message,
  onConfirm,
  onCancel,
  variant,
  confirmLabel,
  overPlaytest = false
}: CustomDialogProps) {
  const { t } = useTranslation();
  if (!isOpen) return null;

  const { icon: Icon, tint, button } = LOOK[variant];
  const isConfirm = type === 'confirm';

  return createPortal(
    <Dialog
      onClose={onCancel}
      overlayStyle={overPlaytest ? { zIndex: 'calc(var(--z-playtest) + 1)' } : undefined}
      className="modal-container modal-container-small animate-slide-in relative overflow-hidden"
      aria-labelledby="dialog-title"
    >
      <CloseButton onClick={onCancel} className="absolute top-3 right-3" />

      <div className="flex gap-4 pr-6">
        <Icon className={`${tint} text-3xl shrink-0`} />
        <div className="flex-1 space-y-2">
          <h3 id="dialog-title" className="modal-title">
            {title}
          </h3>
          <p className="text-sm text-fg-secondary transition-colors duration-300 whitespace-pre-line leading-relaxed">
            {message}
          </p>
        </div>
      </div>

      <div className="flex justify-end gap-2 mt-6">
        {isConfirm ? (
          <button type="button" onClick={onCancel} className="secondary-button py-2 px-4 text-sm font-medium">
            {t('common.cancel')}
          </button>
        ) : null}
        <button
          type="button"
          data-autofocus
          onClick={onConfirm}
          className={`${isConfirm ? button : 'primary-button'} py-2 px-4 text-sm font-medium`}
        >
          {isConfirm ? (confirmLabel ?? t('common.confirm')) : t('common.ok')}
        </button>
      </div>
    </Dialog>,
    document.body
  );
}

export default CustomDialog;
