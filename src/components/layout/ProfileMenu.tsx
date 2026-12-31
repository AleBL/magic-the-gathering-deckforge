import { useRef, useState } from 'react';
import { APP_EVENTS, emitAppEvent } from '../../constants/appEvents';
import { useTranslation } from 'react-i18next';
import { LuChevronDown } from 'react-icons/lu';
import { GearIcon } from '../icons';
import { useClickOutside } from '../../hooks/useClickOutside';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import useInstallPrompt from '../../hooks/useInstallPrompt';
import BackupPanel from '../settings/BackupPanel';
import { CloseButton } from '../ui/Dialog';
import { ProfileMenuMainSection } from './ProfileMenuMainSection';
import { ProfileMenuLanguageSection } from './ProfileMenuLanguageSection';
import { ProfileMenuAboutSection } from './ProfileMenuAboutSection';
import { ProfileMenuHelpSection } from './ProfileMenuHelpSection';

const SECTIONS = {
  language: { titleKey: 'common.language', content: ProfileMenuLanguageSection },
  backup: { titleKey: 'backup.title', content: BackupPanel },
  about: { titleKey: 'strategy.aboutApp', content: ProfileMenuAboutSection },
  help: { titleKey: 'strategy.keyboardShortcuts', content: ProfileMenuHelpSection }
};
export type ProfileMenuSection = keyof typeof SECTIONS;

interface ProfileMenuProps {
  isDarkMode: boolean;
  setIsDarkMode: (value: boolean) => void;
}

function ProfileMenu({ isDarkMode, setIsDarkMode }: ProfileMenuProps) {
  const { t } = useTranslation();
  const { canInstall, promptInstall } = useInstallPrompt();
  const [isOpen, setIsOpen] = useState(false);
  /** The page shown inside the menu; null is its landing page. */
  const [sectionId, setSectionId] = useState<ProfileMenuSection | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const closeMenu = () => {
    setIsOpen(false);
    setSectionId(null);
  };
  useClickOutside(closeMenu, isOpen, menuRef);
  useEscapeKey(() => {
    closeMenu();
    triggerRef.current?.focus();
  }, isOpen);

  const backToMain = () => setSectionId(null);
  const section = sectionId && SECTIONS[sectionId];

  return (
    <div className="profile-menu-wrapper" ref={menuRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={isOpen ? closeMenu : () => setIsOpen(true)}
        className="profile-menu-trigger"
        aria-label={t('strategy.profileMenu')}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        title={t('strategy.profileMenu')}
      >
        {/* A gear, not a person: the app has no account, and the menu holds its settings. */}
        <div className="profile-avatar">
          <GearIcon className="text-sm" />
        </div>
        <LuChevronDown
          className={`text-on-chrome-muted text-xs transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen ? (
        <div
          className="profile-menu-panel custom-scrollbar animate-dropdownEnter origin-top-right z-[var(--z-modal)]"
          role="dialog"
          aria-label={t('common.settings')}
        >
          {section ? (
            <>
              <div className="profile-menu-back-header">
                <button type="button" onClick={backToMain} className="profile-back-btn">
                  <LuChevronDown className="rotate-90 text-xs" />
                  <span className="text-sm font-semibold text-fg">{t(section.titleKey)}</span>
                </button>
                <CloseButton onClick={closeMenu} className="-my-2" />
              </div>
              <div className="profile-menu-divider" />
              <section.content onDone={backToMain} />
            </>
          ) : (
            <ProfileMenuMainSection
              isDarkMode={isDarkMode}
              setIsDarkMode={setIsDarkMode}
              canInstall={canInstall}
              onInstall={() => {
                promptInstall();
                setIsOpen(false);
              }}
              onOpenSection={setSectionId}
              onOpenLifeCounter={() => {
                setIsOpen(false);
                emitAppEvent(APP_EVENTS.openLifeCounter);
              }}
            />
          )}
        </div>
      ) : null}
    </div>
  );
}

export default ProfileMenu;
