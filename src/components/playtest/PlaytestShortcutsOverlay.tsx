import { useTranslation } from 'react-i18next';
import { KeyboardIcon } from '../icons';
import { usePlaytestContext } from './PlaytestContext';
import { PLAYTEST_SHORTCUTS } from '../../constants/appShortcuts';
import { CloseButton, Dialog } from '../ui/Dialog';
import { ShortcutRows } from '../ui/ShortcutRows';

/** Modal listing the playtest keyboard shortcuts, toggled with the "?" key. */
export function PlaytestShortcutsOverlay() {
  const { t } = useTranslation();
  const { isShortcutsOpen, setIsShortcutsOpen } = usePlaytestContext();
  const closeOverlay = () => setIsShortcutsOpen(false);

  if (!isShortcutsOpen) return null;

  return (
    <Dialog
      onClose={closeOverlay}
      overlayClassName="fixed inset-0 z-[var(--z-playtest-dialog)] flex items-center justify-center p-4 bg-gray-950/60 animate-fadeIn"
      aria-labelledby="playtest-shortcuts-title"
      className="bg-surface-1 border border-line-strong rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden"
    >
      <div className="flex items-center justify-between px-5 py-3 border-b border-line">
        <h3 id="playtest-shortcuts-title" className="modal-title">
          <KeyboardIcon aria-hidden="true" />
          {t('playtest.shortcutsTitle')}
        </h3>
        <CloseButton onClick={() => setIsShortcutsOpen(false)} />
      </div>
      <ShortcutRows
        className="px-5 py-3"
        shortcuts={[...PLAYTEST_SHORTCUTS, { keys: ['?'], labelKey: 'playtest.shortcuts' }]}
      />
    </Dialog>
  );
}
