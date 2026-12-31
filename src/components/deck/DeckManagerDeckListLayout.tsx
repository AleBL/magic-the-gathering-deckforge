import { ReactNode } from 'react';
import { Deck } from '../../types/Deck';
import type { DeckListProps } from './DeckList';
import SavedDecksPanel from './SavedDecksPanel';
import { useTranslation } from 'react-i18next';
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu';
import { dispatchPendingAction } from '../../hooks/usePendingAction';

interface DeckManagerDeckListLayoutProps extends DeckListProps {
  /** With null, back to the contents. */
  onSelectDeck: (deck: Deck | null) => void;
  showDeckList: boolean;
  deckPreview: ReactNode;
}

/**
 * At lg+ the two lanes scroll independently: one page-level scrollbar meant that
 * reading a long decklist dragged the saved-decks list along with it.
 *
 * `h-full`, not a `100vh` calculation: `.workspace-body` is already `flex-1` and
 * knows its own height, so guessing it from the viewport overshot by a dozen pixels
 * and left the wrapper with a third, barely-moving scrollbar. Below lg the layout is
 * a single column in normal page flow, so none of this applies.
 */
export function DeckManagerDeckListLayout({
  showDeckList,
  deckPreview,
  ...deckListProps
}: DeckManagerDeckListLayoutProps) {
  const { selectedDeckId, onSelectDeck } = deckListProps;
  const { t } = useTranslation();
  return (
    // `book-spread`: from lg up the two panes are facing pages of the open book (components.css).
    <div
      className={`relative grid grid-cols-1 ${showDeckList ? 'book-spread lg:grid-cols-[var(--contents-page)_1fr]' : 'lg:grid-cols-1'} gap-4 p-4 lg:h-full lg:overflow-hidden`}
    >
      {showDeckList ? <SavedDecksPanel {...deckListProps} /> : null}
      {/* A tab on the book's spine folds the contents page away, so the open deck and its
          analysis take the whole spread; folded, it waits at the left edge to bring it back.
          Between the pages in the DOM, so the spread's first- and last-child rules keep theirs. */}
      {selectedDeckId ? (
        <button
          type="button"
          className={`deck-spine-tab ${showDeckList ? '' : 'deck-spine-tab-folded'}`}
          onClick={() => dispatchPendingAction('toggle-deck-list')}
          title={showDeckList ? t('deck.hideDeckList') : t('deck.showDeckList')}
          aria-label={showDeckList ? t('deck.hideDeckList') : t('deck.showDeckList')}
          aria-expanded={showDeckList}
          aria-controls="saved-decks-panel"
        >
          {showDeckList ? <LuChevronLeft aria-hidden="true" /> : <LuChevronRight aria-hidden="true" />}
        </button>
      ) : null}
      <div className="col-span-1 min-w-0 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:pr-1">
        {/* Below lg an open deck is a page of its own, and this is the way back to the contents. */}
        {selectedDeckId ? (
          <button
            type="button"
            onClick={() => onSelectDeck(null)}
            className="deck-back-link lg:hidden mb-3 flex min-h-11 w-full items-center gap-1.5 border-b border-line-strong text-sm font-semibold text-accent"
          >
            <LuChevronLeft aria-hidden="true" />
            {t('common.decksTab')}
          </button>
        ) : null}
        {deckPreview}
      </div>
    </div>
  );
}
