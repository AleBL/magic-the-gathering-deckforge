import { ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
  LuBook,
  LuChevronDown,
  LuColumns2,
  LuFileInput,
  LuHistory,
  LuCheck,
  LuLightbulb,
  LuPlus,
  LuWandSparkles
} from 'react-icons/lu';
import { Deck } from '../../types/Deck';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { AutosaveIndicator } from './AutosaveIndicator';

interface DeckManagerToolbarProps {
  selectedDeck: Deck | null;
  showDeckList: boolean;
  onToggleDeckList: () => void;
  editingDeckId: string | null;
  hasSavedDecks: boolean;
  showImportExportDropdown: boolean;
  setShowImportExportDropdown: (value: boolean) => void;
  /** Leaves the editor. The deck is already saved, so nothing is asked. */
  onFinishEditing: () => void;
  /** Asks for a name and a format, then opens the new deck in the editor. */
  onNewDeck: () => void;
  onOpenTextImport: () => void;
  onImportFile: (event: ChangeEvent<HTMLInputElement>) => void;
  onExportAll: () => void;
  onOpenHistory: () => void;
  // Opens the Scryfall suggestions modal. Absent when the working deck is empty.
  onOpenSuggestions?: () => void;
}

/** Header for the deck manager: title, info tooltip, and the editing/import-export toolbar. */
export function DeckManagerToolbar({
  selectedDeck,
  showDeckList,
  onToggleDeckList,
  editingDeckId,
  hasSavedDecks,
  showImportExportDropdown,
  setShowImportExportDropdown,
  onFinishEditing,
  onNewDeck,
  onOpenTextImport,
  onImportFile,
  onExportAll,
  onOpenHistory,
  onOpenSuggestions
}: DeckManagerToolbarProps) {
  const { t } = useTranslation();
  useEscapeKey(() => setShowImportExportDropdown(false), showImportExportDropdown);

  // Icon-only on small screens, but keep a >=44px hit area.
  const responsiveActionClasses = 'max-sm:w-11 max-sm:h-11 max-sm:p-0 max-sm:justify-center';
  const labelClasses = 'hidden sm:inline-block sm:max-w-56 truncate';

  // On a phone the editor's own header already names the deck and says it is being edited, and
  // every action here is in the page menu: the title band only pushed the list down.
  const hideOnPhone = Boolean(editingDeckId) && !selectedDeck;

  return (
    <div className={`workspace-header ${hideOnPhone ? 'max-sm:hidden' : ''}`}>
      <div className="manager-title-row">
        <h2 className="text-fg text-xl lg:text-2xl font-serif font-semibold transition-colors duration-300 flex items-center gap-2">
          <LuBook className="text-accent text-xl shrink-0" />
          {t('deck.deckManager')}
          <div className="manager-info-tooltip-trigger group/tooltip">
            <button type="button" className="manager-info-tooltip-btn" aria-label={t('common.info')}>
              <LuLightbulb className="text-warning text-base" />
            </button>
            <div className="manager-info-tooltip-panel">
              <p className="font-medium leading-relaxed">{t('validation.savedLocationNote')}</p>
            </div>
          </div>
        </h2>

        {/* Deck actions live beside the title on md+; hidden on phones, where the
            navbar's MobilePageMenu covers save/clear/import and the
            EditingDeckBanner covers cancel-edit. */}
        <div className="manager-title-actions">
          {selectedDeck ? (
            <>
              <button
                type="button"
                onClick={onOpenHistory}
                className="deck-toolbar-btn"
                title={t('deck.versionHistory')}
              >
                <LuHistory className="text-xs shrink-0" />
                <span className="hidden sm:inline">{t('deck.versionHistory')}</span>
              </button>
              <button
                type="button"
                onClick={onToggleDeckList}
                className="deck-toolbar-btn"
                title={showDeckList ? t('deck.hideDeckList') : t('deck.showDeckList')}
              >
                <LuColumns2 className="text-xs shrink-0" />
                <span className="hidden sm:inline">
                  {showDeckList ? t('deck.hideDeckList') : t('deck.showDeckList')}
                </span>
              </button>
            </>
          ) : (
            // Editing/save actions are covered by the navbar page menu on phones.
            <div className="max-sm:hidden flex flex-wrap items-center gap-2">
              {onOpenSuggestions ? (
                <button
                  type="button"
                  onClick={onOpenSuggestions}
                  className="deck-toolbar-btn"
                  title={t('deck.suggestionsTitle')}
                >
                  <LuWandSparkles className="text-xs shrink-0" />
                  <span className="hidden sm:inline">{t('common.suggestions')}</span>
                </button>
              ) : null}

              {/* Every change is already saved: the editor offers the history as its undo and a
                  plain "Done" to leave, instead of Save, Save as new, Cancel and Clear. */}
              {editingDeckId ? (
                <>
                  <AutosaveIndicator />
                  <button
                    type="button"
                    onClick={onOpenHistory}
                    className="deck-toolbar-btn"
                    title={t('deck.versionHistory')}
                  >
                    <LuHistory className="text-xs shrink-0" />
                    <span className="hidden sm:inline">{t('deck.versionHistory')}</span>
                  </button>
                  <button
                    id="finish-editing-btn"
                    type="button"
                    onClick={onFinishEditing}
                    className={`primary-button text-xs py-1.5 px-3 ${responsiveActionClasses}`}
                    aria-label={t('deck.finishEditing')}
                    title={t('deck.finishEditing')}
                  >
                    <LuCheck className="text-xs shrink-0" />
                    <span className={labelClasses}>{t('deck.finishEditing')}</span>
                  </button>
                </>
              ) : null}

              {!editingDeckId ? (
                <button
                  id="new-deck-btn"
                  type="button"
                  onClick={onNewDeck}
                  className={`primary-button text-xs py-1.5 px-3 ${responsiveActionClasses}`}
                  aria-label={t('deck.newDeck')}
                  title={t('deck.newDeck')}
                >
                  <LuPlus className="text-xs shrink-0" />
                  <span className={labelClasses}>{t('deck.newDeck')}</span>
                </button>
              ) : null}

              {/* Import/Export is for assembling decks, not mid-edit — hide it while editing. */}
              {!editingDeckId ? (
                <div className="relative inline-block text-left">
                  <button
                    type="button"
                    onClick={() => setShowImportExportDropdown(!showImportExportDropdown)}
                    className="secondary-button text-xs py-1.5 px-3"
                  >
                    <LuFileInput className="text-xs shrink-0" />
                    <span className={labelClasses}>{t('deck.importExport')}</span>
                    <LuChevronDown className="text-xs shrink-0" aria-hidden="true" />
                  </button>
                  {showImportExportDropdown ? (
                    <>
                      {/* Backdrop click is a mouse-only convenience; Escape provides the keyboard-equivalent action. */}
                      <div
                        className="fixed inset-0 z-[var(--z-backdrop)]"
                        onClick={() => setShowImportExportDropdown(false)}
                        aria-hidden="true"
                      />
                      <div className="import-export-dropdown">
                        <span className="import-export-dropdown-section">{t('common.import')}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setShowImportExportDropdown(false);
                            onOpenTextImport();
                          }}
                          className="import-export-dropdown-item"
                        >
                          <LuFileInput className="text-fg-muted shrink-0" />
                          {t('deck.importTextList')}
                        </button>
                        <label className="import-export-dropdown-item">
                          <LuFileInput className="text-fg-muted shrink-0" />
                          {t('deck.importDeck')}{' '}
                          <span className="text-[11px] text-fg-muted font-mono ml-auto">.json / .dec</span>
                          <input
                            id="deck-import-file-input"
                            type="file"
                            accept=".json,.dec,.txt,.deck"
                            onChange={(e) => {
                              setShowImportExportDropdown(false);
                              onImportFile(e);
                            }}
                            className="hidden"
                          />
                        </label>
                        {hasSavedDecks ? (
                          <>
                            <div className="import-export-dropdown-divider" />
                            <span className="import-export-dropdown-section">{t('deck.export')}</span>
                            <button
                              type="button"
                              onClick={() => {
                                setShowImportExportDropdown(false);
                                onExportAll();
                              }}
                              className="import-export-dropdown-item"
                            >
                              {t('deck.exportAllDecks')}{' '}
                              <span className="text-[11px] text-fg-muted font-mono ml-auto">.json</span>
                            </button>
                          </>
                        ) : null}
                      </div>
                    </>
                  ) : null}
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
