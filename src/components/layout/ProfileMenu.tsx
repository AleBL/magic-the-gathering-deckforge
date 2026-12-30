import { useState, useRef, useEffect } from 'react';
import { APP_EVENTS, emitAppEvent } from '../../constants/appEvents';
import { useTranslation } from 'react-i18next';
import { LuChevronDown } from 'react-icons/lu';
import { GearIcon } from '../icons';
import { useVisualEffects } from '../../hooks/useVisualEffects';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import useInstallPrompt from '../../hooks/useInstallPrompt';
import { PROFILE_MENU_LANGUAGES } from './profileMenuLanguages';
import { ProfileMenuMainSection } from './ProfileMenuMainSection';
import { ProfileMenuLanguageSection } from './ProfileMenuLanguageSection';
import { ProfileMenuBackupSection } from './ProfileMenuBackupSection';
import { ProfileMenuAboutSection } from './ProfileMenuAboutSection';
import { ProfileMenuHelpSection } from './ProfileMenuHelpSection';
import { APP_SHORTCUTS } from '../../constants/appShortcuts';

interface ProfileMenuProps {
  isDarkMode: boolean;
  setIsDarkMode: (value: boolean) => void;
}

function ProfileMenu({ isDarkMode, setIsDarkMode }: ProfileMenuProps) {
  const { t, i18n } = useTranslation();
  const { effectsEnabled, setEffectsEnabled } = useVisualEffects();
  const { canInstall, promptInstall } = useInstallPrompt();
  const [isOpen, setIsOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<'main' | 'about' | 'help' | 'language' | 'backup'>('main');
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setActiveSection('main');
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentLang =
    PROFILE_MENU_LANGUAGES.find((l) => l.key === (i18n.language?.split('-')[0] || 'en')) || PROFILE_MENU_LANGUAGES[0];

  const changeLanguage = (lang: string) => {
    i18n.changeLanguage(lang);
    setActiveSection('main');
  };

  const shortcuts = APP_SHORTCUTS.map(({ keys, labelKey }) => ({ keys, label: t(labelKey) }));

  const handleToggle = () => {
    setIsOpen((prev) => !prev);
    if (isOpen) setActiveSection('main');
  };

  const closeMenu = () => {
    setIsOpen(false);
    setActiveSection('main');
  };

  useEscapeKey(() => {
    closeMenu();
    triggerRef.current?.focus();
  }, isOpen);

  const backToMain = () => setActiveSection('main');

  return (
    <div className="profile-menu-wrapper" ref={menuRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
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
          {activeSection === 'main' ? (
            <ProfileMenuMainSection
              isDarkMode={isDarkMode}
              setIsDarkMode={setIsDarkMode}
              effectsEnabled={effectsEnabled}
              setEffectsEnabled={setEffectsEnabled}
              currentLang={currentLang}
              canInstall={canInstall}
              onInstall={() => {
                promptInstall();
                setIsOpen(false);
              }}
              onOpenLanguage={() => setActiveSection('language')}
              onOpenBackup={() => setActiveSection('backup')}
              onOpenAbout={() => setActiveSection('about')}
              onOpenHelp={() => setActiveSection('help')}
              onOpenLifeCounter={() => {
                setIsOpen(false);
                emitAppEvent(APP_EVENTS.openLifeCounter);
              }}
            />
          ) : null}

          {activeSection === 'language' ? (
            <ProfileMenuLanguageSection
              currentLang={currentLang}
              onSelectLanguage={changeLanguage}
              onBack={backToMain}
              onClose={closeMenu}
            />
          ) : null}

          {activeSection === 'backup' ? <ProfileMenuBackupSection onBack={backToMain} onClose={closeMenu} /> : null}

          {activeSection === 'about' ? <ProfileMenuAboutSection onBack={backToMain} onClose={closeMenu} /> : null}

          {activeSection === 'help' ? (
            <ProfileMenuHelpSection shortcuts={shortcuts} onBack={backToMain} onClose={closeMenu} />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default ProfileMenu;
