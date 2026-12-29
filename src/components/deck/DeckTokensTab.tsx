import { localizedCardName } from '../../utils/cardFaces';
import { useTranslation } from 'react-i18next';
import { LuPlus } from 'react-icons/lu';
import { Engraving, PaletteIcon, RefreshIcon, TrashIcon, WaitingIcon } from '../icons';
import { Card } from '../../types/Card';
import { DeckRelatedToken } from '../../types/Deck';
import { RelatedToken } from '../../hooks/useCardRelatedTokens';
import { useDeckTokens } from '../../hooks/useDeckTokens';
import { getCardImageUrl } from '../../utils/deckGrouping';
import CardDetailModal from '../card/CardDetailModal';
import { TokenSearchModal } from './TokenSearchModal';
import EmptyState from '../ui/EmptyState';
import ErrorState from '../ui/ErrorState';

interface DeckTokensTabProps {
  cards: Card[];
  cachedTokens?: DeckRelatedToken[];
  onTokensLoaded?: (tokens: RelatedToken[]) => void;
  onTokenClick?: (token: Card) => void;
  onlyHeader?: boolean;
  isEditMode?: boolean;
}

function DeckTokensTab({
  cards,
  cachedTokens,
  onTokensLoaded,
  onTokenClick,
  onlyHeader = false,
  isEditMode = false
}: DeckTokensTabProps) {
  const { t } = useTranslation();
  const {
    presets,
    isSearchModalOpen,
    setIsSearchModalOpen,
    openSearchModal,
    searchTerm,
    setSearchTerm,
    searchResults,
    isSearching,
    searchError,
    selectedTokenForDetail,
    setSelectedTokenForDetail,
    tokenDetailImageUrl,
    handleViewTokenDetail,
    isLoading,
    lookupFailure,
    hasLookedUp,
    localTokens,
    handleDeleteToken,
    handlePresetClick,
    handleSearchTokens,
    handleConfirmAddToken,
    handleAnalyzeDeck
  } = useDeckTokens({ cards, cachedTokens, onTokensLoaded });

  // A deck in the editor always carries a token list, so an empty one there does not say whether
  // anyone ever looked.
  const emptyText =
    hasLookedUp || (cachedTokens && !isEditMode) ? 'noTokensFound' : isEditMode ? 'noTokensYet' : 'notLookedUp';

  if (isLoading) {
    return (
      <div className="h-64 flex flex-col items-center justify-center gap-3 text-fg-muted">
        <WaitingIcon className="text-3xl text-accent" />
        <p className="text-xs font-semibold">{t('tokens.loadingTokens')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 text-left animate-fadeIn">
      {/* Tab Header with Add Token Button */}
      {isEditMode && (
        <div className="flex items-center justify-between border-b border-line pb-2 relative">
          <div className="flex items-center gap-2">
            {/* Analyze deck manually */}
            <button
              type="button"
              onClick={handleAnalyzeDeck}
              className="flex items-center gap-1.5 bg-surface-2 hover:bg-surface-3 text-fg border border-line-strong font-semibold text-xs py-1.5 px-3 rounded-lg transition cursor-pointer"
              title={t('deck.analyzeDeck')}
            >
              <RefreshIcon className="text-xs" />
              {t('deck.analyzeDeck')}
            </button>

            {/* Trigger Token Search Modal */}
            <button
              type="button"
              onClick={openSearchModal}
              className="flex items-center gap-1.5 bg-surface-3 hover:bg-surface-3 text-fg font-semibold text-xs py-1.5 px-3 rounded-lg shadow-sm transition cursor-pointer"
            >
              <LuPlus className="text-xs" />
              {t('tokens.addToken')}
            </button>
          </div>
        </div>
      )}

      {localTokens.length === 0 && lookupFailure ? (
        <ErrorState
          title={t('tokens.lookupFailed')}
          message={lookupFailure === 'offline' ? t('search.noConnection') : t('tokens.lookupFailedNote')}
          onRetry={handleAnalyzeDeck}
        />
      ) : localTokens.length === 0 ? (
        <EmptyState
          icon={<Engraving name="info" />}
          title={t(`tokens.${emptyText}`)}
          description={t(`tokens.${emptyText}Note`)}
          action={
            isEditMode || emptyText !== 'noTokensFound'
              ? { label: t('tokens.lookUp'), onClick: handleAnalyzeDeck }
              : undefined
          }
        />
      ) : (
        !onlyHeader && (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
            {localTokens.map(({ tokenCard, generatorCardName }) => {
              const imgUrl = getCardImageUrl(tokenCard);

              return (
                <div
                  key={tokenCard.id}
                  className="relative border border-line bg-surface-1/40 rounded-xl p-2.5 flex flex-col items-center justify-between shadow-xs hover:shadow-md transition duration-300 group"
                >
                  {/* Trash/Delete icon button */}
                  {isEditMode && (
                    <button
                      type="button"
                      onClick={() => handleDeleteToken(tokenCard.id)}
                      title={t('tokens.deleteToken')}
                      className="absolute top-1.5 right-1.5 z-20 w-6 h-6 rounded-full bg-danger-soft text-danger hover:bg-danger-fill hover:text-on-danger border border-danger/40 flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-300 cursor-pointer shadow-sm"
                    >
                      <TrashIcon className="text-xs" />
                    </button>
                  )}

                  {/* Token Miniature Image */}
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label={localizedCardName(tokenCard)}
                    onClick={() => onTokenClick?.(tokenCard)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onTokenClick?.(tokenCard);
                      }
                    }}
                    className="relative w-full h-34 rounded-lg overflow-hidden border border-line bg-slate-950 flex items-center justify-center mb-2 cursor-pointer group/img shrink-0"
                  >
                    {imgUrl ? (
                      <img
                        src={imgUrl}
                        alt={tokenCard.name}
                        className="w-full h-full object-cover transition-transform duration-300 pointer-events-none"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-1.5 p-1 text-center w-full h-full bg-surface-1 border border-line rounded-lg">
                        <PaletteIcon className="text-accent text-xs shrink-0" />
                        <span className="text-xs text-fg-muted font-semibold leading-tight break-words line-clamp-3 select-none">
                          {tokenCard.name}
                        </span>
                      </div>
                    )}
                    {/* Click hint overlay */}
                    <div className="absolute inset-0 bg-accent-soft group-hover/img:bg-indigo-900/25 transition-colors duration-300 flex items-center justify-center">
                      <span className="text-xs text-white font-semibold opacity-0 group-hover/img:opacity-100 transition-opacity drop-shadow">
                        {t('tokens.viewLabel')}
                      </span>
                    </div>
                  </div>

                  {/* Text metadata */}
                  <div className="w-full text-center space-y-0.5 min-w-0">
                    <h5 className="text-xs font-semibold text-fg truncate leading-tight">
                      {localizedCardName(tokenCard)}
                    </h5>
                    <p className="text-xs text-fg-muted truncate font-semibold">
                      {t('common.generatedBy')}: <span className="font-semibold text-accent">{generatorCardName}</span>
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* Visual Token Search & Quick Presets Modal */}
      {isSearchModalOpen && (
        <TokenSearchModal
          onClose={() => setIsSearchModalOpen(false)}
          presets={presets}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          searchResults={searchResults}
          isSearching={isSearching}
          searchError={searchError}
          onSearch={handleSearchTokens}
          onPresetClick={handlePresetClick}
          onSelectToken={handleViewTokenDetail}
          onConfirmAdd={handleConfirmAddToken}
        />
      )}

      {selectedTokenForDetail && (
        <CardDetailModal
          card={selectedTokenForDetail}
          imageUrl={tokenDetailImageUrl}
          onAddToDeck={handleConfirmAddToken}
          onAddTokenToDeck={handleConfirmAddToken}
          onClose={() => setSelectedTokenForDetail(null)}
          isToken={true}
        />
      )}
    </div>
  );
}

export default DeckTokensTab;
