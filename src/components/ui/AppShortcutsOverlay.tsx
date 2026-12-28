import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { LuX } from 'react-icons/lu';
import { KeyboardIcon } from '../icons';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { SHORTCUT_GROUPS } from '../../constants/appShortcuts';

interface AppShortcutsOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

/** Global keyboard-shortcut reference, toggled with the "?" key. */
export default function AppShortcutsOverlay({ isOpen, onClose }: AppShortcutsOverlayProps) {
  const { t } = useTranslation();
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen);
  useEscapeKey(onClose, isOpen);

  if (!isOpen) return null;

  return createPortal(
    // Backdrop click is a mouse-only convenience; Escape and the close button provide the keyboard-equivalent action.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events
    <div
      className="fixed inset-0 z-[var(--z-toast)] flex items-center justify-center p-4 bg-gray-950/60 animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-shortcuts-title"
        className="bg-surface-1 border border-line rounded-2xl shadow-2xl w-full max-w-3xl max-h-[85vh] overflow-y-auto animate-dropdownEnter"
      >
        <div className="flex items-center justify-between px-5 py-3 border-b border-line">
          <h3 id="app-shortcuts-title" className="modal-title">
            <KeyboardIcon aria-hidden="true" />
            {t('commandPalette.shortcutsTitle')}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="text-fg-muted hover:text-fg-secondary p-1.5 rounded-lg hover:bg-surface-2 transition cursor-pointer"
          >
            <LuX />
          </button>
        </div>
        <div className="shortcut-groups">
          {SHORTCUT_GROUPS.map((group) => (
            <section key={group.titleKey}>
              <h4 className="rule-heading mb-1 font-display">{t(group.titleKey)}</h4>
              <dl>
                {group.shortcuts.map((row) => (
                  <div key={row.labelKey} className="shortcut-row">
                    <dt>{t(row.labelKey)}</dt>
                    <dd>
                      {row.keys.map((key) => (
                        <kbd key={key} className="shortcut-key">
                          {key.includes('.') ? t(key) : key}
                        </kbd>
                      ))}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
}
