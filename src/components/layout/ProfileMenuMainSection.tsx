import { useId, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { IconType } from 'react-icons';
import { useTranslation } from 'react-i18next';
import { LuChevronDown, LuGithub } from 'react-icons/lu';
import {
  DownloadIcon,
  GlobeIcon,
  InfoIcon,
  KeyboardIcon,
  MoonIcon,
  ShieldIcon,
  SunIcon,
  SwordsIcon,
  WandIcon
} from '../icons';
import { APP_VERSION, APP_NAME, GITHUB_REPO_URL, LATEST_RELEASE_PAGE } from '../../constants';
import { useVisualEffects } from '../../hooks/useVisualEffects';
import { useAppUpdate } from '../../store/useAppUpdate';
import type { ProfileMenuSection } from './ProfileMenu';
import { currentMenuLanguage } from './profileMenuLanguages';
import { BrandMark } from './BrandMark';
import { useBackupRecord } from '../../store/useBackupRecord';
import { formatDay } from '../../utils/numberFormat';
import { applyTextSize, readTextSize, TEXT_SIZES, TextSize } from '../../utils/textSize';
import { SegmentedControl } from '../ui/SegmentedControl';
import { DeskColorChoice } from './DeskColorChoice';

interface ProfileMenuMainSectionProps {
  readonly isDarkMode: boolean;
  readonly setIsDarkMode: (value: boolean) => void;
  readonly canInstall: boolean;
  readonly onInstall: () => void;
  readonly onOpenSection: (section: ProfileMenuSection) => void;
  readonly onOpenLifeCounter: () => void;
}

const TEXT_SIZE_NAMES: Record<TextSize, string> = {
  sm: 'common.textSizeSmaller',
  md: 'common.textSizeNormal',
  lg: 'common.textSizeLarge',
  xl: 'common.textSizeLarger',
  '2xl': 'common.textSizeLargest'
};

const THEMES = [
  { isDark: false, page: 'theme-swatch-page-light', icon: SunIcon, labelKey: 'common.themeLight' },
  { isDark: true, page: 'theme-swatch-page-dark', icon: MoonIcon, labelKey: 'common.themeDark' }
];

interface MenuEntryProps {
  icon: IconType;
  label: string;
  /** A second, muted line under the label. */
  note?: string;
  onClick: () => void;
  className?: string;
  /** What ends the row, usually the arrow into another page of the menu. */
  children?: ReactNode;
}

function MenuEntry({ icon: Icon, label, note, onClick, className = '', children }: MenuEntryProps) {
  return (
    <button type="button" className={`profile-menu-item ${className}`} onClick={onClick}>
      <div className="flex items-center gap-2">
        <Icon className="text-fg-muted text-sm shrink-0" />
        <span className="flex flex-col text-left">
          <span>{label}</span>
          {note ? <span className="text-xs text-fg-muted">{note}</span> : null}
        </span>
      </div>
      {children}
    </button>
  );
}

const ENTRY_ARROW = <LuChevronDown className="text-fg-muted text-xs -rotate-90" />;

/**
 * The menu's landing page: the app's mark and name at the top, then three named groups —
 * appearance, your data and the table, about and help — instead of one long list split by
 * hairlines.
 */
export function ProfileMenuMainSection({
  isDarkMode,
  setIsDarkMode,
  canInstall,
  onInstall,
  onOpenSection,
  onOpenLifeCounter
}: ProfileMenuMainSectionProps) {
  const { t, i18n } = useTranslation();
  const { effectsEnabled, setEffectsEnabled } = useVisualEffects();
  const language = currentMenuLanguage(i18n.language);
  const newer = useAppUpdate((state) => state.newer);
  const themeLabelId = useId();
  const lastBackup = useBackupRecord((state) => state.last);
  const [textSize, setTextSize] = useState(readTextSize);

  // Left picks light and right picks dark, focus following the choice, as in any radio group.
  const moveThemeChoice = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const dark = event.key === 'ArrowRight';
    setIsDarkMode(dark);
    const options = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    options?.[dark ? 1 : 0]?.focus();
  };

  return (
    <>
      {/* The app has no account, so the menu opens on the app's own mark rather than a person. */}
      <div className="profile-menu-header">
        <div className="flex items-center gap-3">
          <div className="profile-menu-brand" aria-hidden="true">
            <BrandMark className="w-7 h-7" />
          </div>
          <div>
            <p className="font-display text-[length:calc(1.0625rem*var(--text-k))] text-fg">{APP_NAME}</p>
            <p className="text-xs text-fg-muted">
              {t('strategy.version')} {APP_VERSION}
            </p>
          </div>
        </div>
      </div>

      {newer ? (
        <a href={LATEST_RELEASE_PAGE} target="_blank" rel="noopener noreferrer" className="profile-menu-item">
          <span className="flex items-center gap-2">
            <DownloadIcon className="text-accent text-sm shrink-0" aria-hidden="true" />
            {t('common.downloadVersion', { version: newer })}
          </span>
        </a>
      ) : null}

      <p className="profile-menu-group font-display">{t('common.menuAppearance')}</p>

      {/* The theme as two small pages, light and dark, so it is seen before it is picked. */}
      <div className="profile-menu-row profile-menu-row-stacked">
        <span id={themeLabelId} className="text-sm font-medium text-fg-secondary">
          {t('common.theme')}
        </span>
        <div className="theme-swatches" role="radiogroup" aria-labelledby={themeLabelId}>
          {THEMES.map(({ isDark, page, icon: Icon, labelKey }) => (
            <button
              key={labelKey}
              type="button"
              role="radio"
              aria-checked={isDark === isDarkMode}
              tabIndex={isDark === isDarkMode ? 0 : -1}
              onClick={() => setIsDarkMode(isDark)}
              onKeyDown={moveThemeChoice}
              className="theme-swatch"
            >
              <span className={`theme-swatch-page ${page}`} aria-hidden="true">
                <svg viewBox="0 0 100 46" preserveAspectRatio="none" className="w-full h-full">
                  <rect x="10" y="11" width="46" height="2" fill="currentColor" />
                  <rect x="10" y="19" width="66" height="2" fill="currentColor" opacity="0.55" />
                  <rect x="10" y="27" width="38" height="2" fill="currentColor" opacity="0.35" />
                  <rect x="10" y="35" width="22" height="2" fill="var(--swatch-rubric)" />
                </svg>
              </span>
              <span className="flex items-center gap-1.5">
                <Icon aria-hidden="true" />
                {t(labelKey)}
              </span>
            </button>
          ))}
        </div>
      </div>

      <DeskColorChoice />

      <div className="profile-menu-row profile-menu-row-stacked">
        <span className="flex justify-between gap-3 text-sm font-medium text-fg-secondary">
          {t('common.textSize')}
          <span className="font-normal text-fg-muted">{t(TEXT_SIZE_NAMES[textSize])}</span>
        </span>
        <SegmentedControl
          ariaLabel={t('common.textSize')}
          value={textSize}
          onChange={(size) => {
            setTextSize(size);
            applyTextSize(size);
          }}
          options={TEXT_SIZES.map((size, index) => ({
            value: size,
            label: (
              <span
                aria-hidden="true"
                className="font-book leading-none"
                style={{ fontSize: `${0.875 + index * 0.1875}rem` }}
              >
                A
              </span>
            ),
            ariaLabel: t(TEXT_SIZE_NAMES[size]),
            title: t(TEXT_SIZE_NAMES[size])
          }))}
          className="w-full"
          optionClassName="flex-1"
        />
      </div>

      <div className="profile-menu-row">
        <div className="flex items-center gap-2 text-fg-secondary">
          <WandIcon className="text-sm text-fg-muted shrink-0" aria-hidden="true" />
          {/* What the switch turns off, said: the name alone did not tell. */}
          <span className="flex flex-col">
            <span className="text-sm font-medium">{t('common.visualEffects')}</span>
            <span className="text-xs text-fg-muted">{t('common.visualEffectsHint')}</span>
          </span>
        </div>
        <button
          type="button"
          onClick={() => setEffectsEnabled(!effectsEnabled)}
          className={`profile-toggle ${effectsEnabled ? 'profile-toggle-on' : 'profile-toggle-off'}`}
          role="switch"
          aria-checked={effectsEnabled}
          aria-label={t('common.visualEffects')}
        >
          <span className={`profile-toggle-thumb ${effectsEnabled ? 'translate-x-5' : 'translate-x-0.5'}`} />
        </button>
      </div>

      <MenuEntry icon={GlobeIcon} label={t('common.language')} onClick={() => onOpenSection('language')}>
        <div className="flex items-center gap-1.5">
          <img src={language.iconPath} alt="" className="w-4 h-4 rounded-full object-cover" />
          <span className="text-xs text-fg-muted">{language.label}</span>
          {ENTRY_ARROW}
        </div>
      </MenuEntry>

      {canInstall ? <MenuEntry icon={DownloadIcon} label={t('common.installApp')} onClick={onInstall} /> : null}

      <p className="profile-menu-group font-display">{t('common.menuDataTable')}</p>

      <MenuEntry
        icon={ShieldIcon}
        label={t('backup.title')}
        note={lastBackup ? t('backup.lastOn', { date: formatDay(lastBackup) }) : t('backup.never')}
        onClick={() => onOpenSection('backup')}
      >
        {ENTRY_ARROW}
      </MenuEntry>
      <MenuEntry icon={SwordsIcon} label={t('lifeCounter.title')} onClick={onOpenLifeCounter} />

      <p className="profile-menu-group font-display">{t('common.menuAboutHelp')}</p>

      <MenuEntry icon={InfoIcon} label={t('strategy.aboutApp')} onClick={() => onOpenSection('about')}>
        {ENTRY_ARROW}
      </MenuEntry>
      {/* Hidden below sm: a phone has no physical keyboard, so the shortcuts are unusable there. */}
      <MenuEntry
        icon={KeyboardIcon}
        label={t('common.help')}
        onClick={() => onOpenSection('help')}
        className="hidden sm:flex"
      >
        {ENTRY_ARROW}
      </MenuEntry>

      <a href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer" className="profile-menu-item">
        <div className="flex items-center gap-2">
          <LuGithub className="text-fg-secondary text-sm shrink-0" />
          <span>{t('strategy.gitHub')}</span>
        </div>
        <span className="text-xs text-fg-muted">↗</span>
      </a>
    </>
  );
}
