import { useTranslation } from 'react-i18next';
import { GrimoireIcon, SearchIcon, ShelfIcon } from '../icons';
import { BrandMark } from './BrandMark';
import ProfileMenu from './ProfileMenu';
import MobilePageMenu from './MobilePageMenu';
import OfflineIndicator from '../ui/OfflineIndicator';
import { AppTab } from '../../types';

interface HeaderProps {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  isOnline: boolean;
  isDarkMode: boolean;
  setIsDarkMode: (val: boolean) => void;
  onOpenCommands: () => void;
}

function Header({ activeTab, setActiveTab, isOnline, isDarkMode, setIsDarkMode, onOpenCommands }: HeaderProps) {
  const { t } = useTranslation();

  return (
    <header className="header-container">
      <div className="header-toolbar">
        <div className="app-brand">
          <div className="app-brand-logo-wrapper">
            <BrandMark className="app-brand-logo-image" />
          </div>
          <h1 className="app-brand-title">{t('common.appTitle')}</h1>
        </div>
        <nav className="tab-group">
          <button
            id="nav-search-btn"
            onClick={() => setActiveTab('search')}
            className={`tab-button ${activeTab === 'search' ? 'tab-button-active' : ''}`}
            aria-current={activeTab === 'search' ? 'page' : undefined}
            aria-label={t('common.searchTab')}
          >
            <SearchIcon className="tab-button-icon" />
            <span>{t('common.searchTab')}</span>
          </button>
          <button
            onClick={() => setActiveTab('deck')}
            className={`tab-button ${activeTab === 'deck' ? 'tab-button-active' : ''}`}
            aria-current={activeTab === 'deck' ? 'page' : undefined}
            aria-label={t('common.decksTab')}
          >
            <GrimoireIcon className="tab-button-icon" />
            <span>{t('common.decksTab')}</span>
          </button>
          <button
            onClick={() => setActiveTab('collection')}
            className={`tab-button ${activeTab === 'collection' ? 'tab-button-active' : ''}`}
            aria-current={activeTab === 'collection' ? 'page' : undefined}
            aria-label={t('collection.title')}
          >
            <ShelfIcon className="tab-button-icon" />
            <span>{t('collection.tab')}</span>
          </button>
        </nav>
        <div className="header-actions">
          {isOnline ? null : <OfflineIndicator />}
          <button type="button" className="header-goto" onClick={onOpenCommands} title={t('commandPalette.openHint')}>
            <SearchIcon aria-hidden="true" />
            <span>{t('commandPalette.open')}</span>
            <kbd aria-hidden="true">Ctrl K</kbd>
          </button>
          <MobilePageMenu activeTab={activeTab} />
          <ProfileMenu isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} />
        </div>
      </div>
    </header>
  );
}

export default Header;
