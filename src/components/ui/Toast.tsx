import { LuX } from 'react-icons/lu';
import { InfoIcon, SuccessIcon, WarningIcon } from '../icons';
import { useTranslation } from 'react-i18next';
import type { ToastItem } from '../../types/Toast';

interface ToastStackProps {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}

const ICONS = {
  success: <SuccessIcon className="text-lg shrink-0 text-success" aria-hidden="true" />,
  error: <WarningIcon className="text-lg shrink-0 text-danger" aria-hidden="true" />,
  warning: <WarningIcon className="text-lg shrink-0 text-warning" aria-hidden="true" />,
  info: <InfoIcon className="text-lg shrink-0 text-fg-muted" aria-hidden="true" />
};

/**
 * Solid cards, not glass, and the variant shows as its icon rather than a coloured side stripe.
 * z-[var(--z-toast)] keeps the stack above the phone's bottom tab bar and any open sheet, and
 * the bottom offset clears that bar (about 56px plus the safe area) below `sm`.
 */
function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  const { t } = useTranslation();
  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack fixed bottom-[calc(env(safe-area-inset-bottom,0px)+4.5rem)] sm:bottom-5 right-5 left-5 md:left-auto md:w-full md:max-w-sm z-[var(--z-toast)] flex flex-col gap-2 pointer-events-none">
      {toasts.map((toast) => {
        // Only errors and warnings interrupt a screen reader. Every add to a deck confirms with a
        // toast, and an assertive one cut off whatever was being read each time.
        const urgent = toast.variant === 'error' || toast.variant === 'warning';
        return (
          <div
            key={toast.id}
            className="pointer-events-auto rounded-xl border border-line bg-surface-1 shadow-lg animate-toast-enter"
          >
            <div
              className="p-3.5 flex items-center justify-between gap-3"
              role={urgent ? 'alert' : 'status'}
              aria-live={urgent ? 'assertive' : 'polite'}
            >
              <div className="flex items-center gap-3 min-w-0">
                {ICONS[toast.variant]}
                <span className="text-sm font-medium text-fg">{toast.message}</span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {toast.action ? (
                  <button
                    type="button"
                    onClick={() => {
                      toast.action?.onClick();
                      onDismiss(toast.id);
                    }}
                    className="ghost-button px-2.5 py-1 text-xs"
                  >
                    {toast.action.label}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => onDismiss(toast.id)}
                  className="ghost-button p-1.5"
                  aria-label={t('common.close')}
                >
                  <LuX aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default ToastStack;
