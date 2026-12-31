import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { KeyboardIcon } from '../icons';
import { SHORTCUT_GROUPS } from '../../constants/appShortcuts';
import { CloseButton, Dialog } from './Dialog';
import { ShortcutRows } from './ShortcutRows';

interface AppShortcutsOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

/** Global keyboard-shortcut reference, toggled with the "?" key. */
export default function AppShortcutsOverlay({ isOpen, onClose }: AppShortcutsOverlayProps) {
  const { t } = useTranslation();

  if (!isOpen) return null;

  return createPortal(
    <Dialog
      onClose={onClose}
      overlayClassName="fixed inset-0 z-[var(--z-toast)] flex items-center justify-center p-4 bg-gray-950/60 animate-fadeIn"
      aria-labelledby="app-shortcuts-title"
      className="bg-surface-1 border border-line rounded-2xl shadow-2xl w-full max-w-3xl max-h-[85vh] overflow-y-auto animate-dropdownEnter"
    >
      <div className="flex items-center justify-between px-5 py-3 border-b border-line">
        <h3 id="app-shortcuts-title" className="modal-title">
          <KeyboardIcon aria-hidden="true" />
          {t('commandPalette.shortcutsTitle')}
        </h3>
        <CloseButton onClick={onClose} />
      </div>
      <div className="shortcut-groups">
        {SHORTCUT_GROUPS.map((group) => (
          <section key={group.titleKey}>
            <h4 className="rule-heading mb-1 font-display">{t(group.titleKey)}</h4>
            <ShortcutRows shortcuts={group.shortcuts} />
          </section>
        ))}
      </div>
    </Dialog>,
    document.body
  );
}
