import { useTranslation } from 'react-i18next';
import { LuX } from 'react-icons/lu';
import { KeyboardIcon } from '../icons';
import { usePlaytestContext } from './PlaytestContext';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { PLAYTEST_SHORTCUTS } from '../../constants/appShortcuts';

/** Modal listing the playtest keyboard shortcuts, toggled with the "?" key. */
export function PlaytestShortcutsOverlay() {
  const { t } = useTranslation();
  const { isShortcutsOpen, setIsShortcutsOpen } = usePlaytestContext();
  const closeOverlay = () => setIsShortcutsOpen(false);
  const dialogRef = useFocusTrap<HTMLDivElement>(isShortcutsOpen);
  useEscapeKey(closeOverlay, isShortcutsOpen);

  if (!isShortcutsOpen) return null;

  return (
    // Backdrop click is a mouse-only convenience; Escape and the close button provide the keyboard-equivalent action.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events
    <div
      className="fixed inset-0 z-[var(--z-playtest-dialog)] flex items-center justify-center p-4 bg-gray-950/60 animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeOverlay();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="playtest-shortcuts-title"
        className="bg-surface-1 border border-line-strong rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-3 border-b border-line">
          <h3 id="playtest-shortcuts-title" className="modal-title">
            <KeyboardIcon aria-hidden="true" />
            {t('playtest.shortcutsTitle')}
          </h3>
          <button
            type="button"
            onClick={() => setIsShortcutsOpen(false)}
            aria-label={t('common.close')}
            className="text-fg-secondary hover:text-fg p-1.5 rounded-lg hover:bg-surface-2 transition cursor-pointer"
          >
            <LuX />
          </button>
        </div>
        <dl className="px-5 py-3">
          {[...PLAYTEST_SHORTCUTS, { keys: ['?'], labelKey: 'playtest.shortcuts' }].map((row) => (
            <div key={row.labelKey} className="shortcut-row">
              <dt>{t(row.labelKey)}</dt>
              <dd>
                {row.keys.map((key) => (
                  <kbd key={key} className="shortcut-key">
                    {key}
                  </kbd>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
