import type { ComponentProps, CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { LuX } from 'react-icons/lu';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useSwipeToClose } from '../../hooks/useSwipeToClose';

interface DialogProps extends Omit<ComponentProps<'div'>, 'style'> {
  onClose: () => void;
  /** Classes of the backdrop, which also places the panel. */
  overlayClassName?: string;
  overlayStyle?: CSSProperties;
  /** Off for a form, where a stray click outside would lose what was typed. */
  closeOnBackdrop?: boolean;
  /** Off while Escape belongs to something above, or the work under way cannot be left. */
  dismissible?: boolean;
  /** A bottom sheet on a phone: it can also be dragged shut (put a `GrabHandle` first). */
  sheet?: boolean;
}

/**
 * The window every modal is built on: the backdrop, the focus trap, Escape and the dialog role.
 * Mount it only while open. The remaining props (class, label) go to the panel.
 */
export function Dialog({
  onClose,
  overlayClassName = 'modal-overlay',
  overlayStyle,
  closeOnBackdrop = true,
  dismissible = true,
  sheet = false,
  children,
  ...panel
}: DialogProps) {
  const panelRef = useFocusTrap<HTMLDivElement>(true);
  useEscapeKey(onClose, dismissible);
  const swipe = useSwipeToClose<HTMLDivElement>(onClose);

  return (
    // Backdrop click is a pointer-only convenience; Escape and the dialog's own buttons cover the keyboard.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events
    <div
      className={overlayClassName}
      style={overlayStyle}
      onClick={(event) => {
        if (closeOnBackdrop && dismissible && event.target === event.currentTarget) onClose();
      }}
    >
      <div ref={panelRef} role="dialog" aria-modal="true" {...(sheet && dismissible ? swipe : undefined)} {...panel}>
        {children}
      </div>
    </div>
  );
}

/** Says that a sheet can be dragged shut. The drag works from anywhere on it, not just here. */
export function GrabHandle({ className = 'pt-2.5 pb-1' }: { className?: string }) {
  return (
    <div className={`sm:hidden flex shrink-0 justify-center ${className}`} aria-hidden="true">
      <div className="w-10 h-1.5 rounded-full bg-surface-3" />
    </div>
  );
}

export function CloseButton({ className = '', ...button }: ComponentProps<'button'>) {
  const { t } = useTranslation();
  return (
    <button type="button" className={`close-button ${className}`} aria-label={t('common.close')} {...button}>
      <LuX aria-hidden="true" />
    </button>
  );
}
