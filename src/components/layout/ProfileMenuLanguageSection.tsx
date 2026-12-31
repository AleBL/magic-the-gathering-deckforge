import { useTranslation } from 'react-i18next';
import { LuCheck } from 'react-icons/lu';
import { currentMenuLanguage, PROFILE_MENU_LANGUAGES } from './profileMenuLanguages';

/** `onDone` runs once a language is picked. */
export function ProfileMenuLanguageSection({ onDone }: { onDone: () => void }) {
  const { i18n } = useTranslation();
  const current = currentMenuLanguage(i18n.language);

  return PROFILE_MENU_LANGUAGES.map((lang) => (
    <button
      key={lang.key}
      type="button"
      onClick={() => {
        i18n.changeLanguage(lang.key);
        onDone();
      }}
      className="profile-menu-item"
    >
      <div className="flex items-center gap-2.5">
        <img src={lang.iconPath} alt="" className="w-5 h-5 rounded-full object-cover shadow-sm" />
        <span className="font-medium text-fg">{lang.label}</span>
      </div>
      {current === lang ? <LuCheck className="text-accent text-xs" /> : null}
    </button>
  ));
}
