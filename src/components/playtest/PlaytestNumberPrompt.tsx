import type { FormEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog } from '../ui/Dialog';

interface PlaytestNumberPromptProps {
  title: string;
  /** What goes above the field. */
  children: ReactNode;
  /** Names the field, which is then set apart from what is above it. */
  label?: string;
  defaultValue: number;
  max?: number;
  onConfirm: (value: number) => void;
  onClose: () => void;
}

/** Asks for one whole number, from 1 up. */
export function PlaytestNumberPrompt({
  title,
  children,
  label,
  defaultValue,
  max,
  onConfirm,
  onClose
}: PlaytestNumberPromptProps) {
  const { t } = useTranslation();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = parseInt(new FormData(event.currentTarget).get('value') as string, 10);
    if (value > 0) onConfirm(value);
    onClose();
  };

  return (
    <Dialog
      onClose={onClose}
      overlayClassName="fixed inset-0 z-[var(--z-playtest-dialog)] flex items-center justify-center bg-gray-950/60 p-4 animate-fadeIn"
      closeOnBackdrop={false}
      aria-labelledby="number-prompt-title"
      className="bg-surface-1 border border-line-strong rounded-xl shadow-2xl p-6 flex flex-col gap-4"
    >
      <h3 id="number-prompt-title" className="modal-title">
        {title}
      </h3>
      {children}
      <form onSubmit={handleSubmit} className={`flex flex-col gap-4 ${label ? 'border-t border-line pt-4' : ''}`}>
        {label ? (
          <label htmlFor="number-prompt-field" className="-mb-2 text-sm text-fg-secondary">
            {label}
          </label>
        ) : null}
        <input
          id="number-prompt-field"
          name="value"
          type="number"
          aria-label={label ? undefined : title}
          min="1"
          max={max}
          defaultValue={defaultValue}
          className="w-full bg-surface-0 border border-line-strong rounded-lg px-4 py-2 text-fg focus:outline-none focus:border-accent/50 focus:ring-1 focus:ring-focus"
        />
        <div className="flex gap-3 justify-end mt-2">
          <button type="button" onClick={onClose} className="secondary-button">
            {t('common.cancel')}
          </button>
          <button type="submit" className="primary-button">
            {t('common.confirm')}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
