import { ReactNode, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { LuX } from 'react-icons/lu';
import { InfoIcon, SuccessIcon, WarningIcon } from '../icons';
import { AlertVariant } from '../../types';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useEscapeKey } from '../../hooks/useEscapeKey';

interface CustomDialogProps {
  isOpen: boolean;
  type: 'alert' | 'confirm';
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  variant?: AlertVariant;
  /** The confirm button's verb; falls back to "Confirm". */
  confirmLabel?: string;
  /** Asked from inside the fullscreen playtest, which sits above every other layer. */
  overPlaytest?: boolean;
}

function CustomDialog({
  isOpen,
  type,
  title,
  message,
  onConfirm,
  onCancel,
  variant = AlertVariant.INFO,
  confirmLabel,
  overPlaytest = false
}: CustomDialogProps) {
  const { t } = useTranslation();

  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen);
  const confirmBtnRef = useRef<HTMLButtonElement>(null);
  const alertBtnRef = useRef<HTMLButtonElement>(null);
  useEscapeKey(onCancel, isOpen);

  useEffect(() => {
    if (!isOpen) return;

    // Focus the primary button (overrides useFocusTrap's default first-element focus)
    if (type === 'confirm') {
      confirmBtnRef.current?.focus();
    } else {
      alertBtnRef.current?.focus();
    }
  }, [isOpen, type]);

  if (!isOpen) return null;

  const iconMap = {
    [AlertVariant.DANGER]: <WarningIcon className="text-danger text-3xl shrink-0" />,
    [AlertVariant.WARNING]: <WarningIcon className="text-warning text-3xl shrink-0" />,
    [AlertVariant.SUCCESS]: <SuccessIcon className="text-success text-3xl shrink-0" />,
    [AlertVariant.INFO]: <InfoIcon className="text-accent text-3xl shrink-0" />
  };

  return createPortal(
    // Backdrop click is a mouse-only convenience; Escape and the close button provide the keyboard-equivalent action.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events
    <div
      className="modal-overlay animate-fadeIn"
      style={overPlaytest ? { zIndex: 'calc(var(--z-playtest) + 1)' } : undefined}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        className="modal-container modal-container-small animate-slide-in relative overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
      >
        <button
          type="button"
          onClick={onCancel}
          className="modal-close-btn absolute top-3 right-3"
          aria-label={t('common.close')}
        >
          <LuX className="text-base" />
        </button>

        <div className="flex gap-4 pr-6">
          {iconMap[variant]}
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
          {type === 'confirm' ? (
            <>
              <button type="button" onClick={onCancel} className="secondary-button py-2 px-4 text-sm font-medium">
                {t('common.cancel')}
              </button>
              <button
                ref={confirmBtnRef}
                type="button"
                onClick={onConfirm}
                className={`${
                  variant === AlertVariant.DANGER
                    ? 'danger-button'
                    : variant === AlertVariant.WARNING
                      ? 'warning-button'
                      : variant === AlertVariant.SUCCESS
                        ? 'success-button'
                        : 'primary-button'
                } py-2 px-4 text-sm font-medium`}
              >
                {confirmLabel ?? t('common.confirm')}
              </button>
            </>
          ) : (
            <button
              ref={alertBtnRef}
              type="button"
              onClick={onConfirm}
              className="primary-button py-2 px-4 text-sm font-medium"
            >
              {t('common.ok')}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  ) as unknown as ReactNode;
}

export default CustomDialog;
