import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuLayoutGrid } from 'react-icons/lu';
import DeckList, { DeckListProps } from './DeckList';
import AllDecksModal from './AllDecksModal';

interface SavedDecksPanelProps extends DeckListProps {
  // Total saved decks. Distinct from `decks.length`, which may include the in-progress (unsaved)
  // editing deck: with none saved, a phone shows only the ways to start one.
  savedDeckCount: number;
}

function SavedDecksPanel({ savedDeckCount, ...deckListProps }: SavedDecksPanelProps) {
  const { t } = useTranslation();
  const [isAllDecksOpen, setIsAllDecksOpen] = useState(false);

  return (
    // Below lg the contents are a page of their own: shown while no deck is open, put away while
    // one is (it opens with "‹ My decks" to come back). From lg they are the spread's left page.
    <div
      className={`col-span-1 lg:flex lg:flex-col lg:min-h-0 ${
        deckListProps.selectedDeckId || savedDeckCount === 0 ? 'max-lg:hidden' : ''
      }`}
    >
      <div id="saved-decks-panel" className="lg:flex lg:flex-col lg:min-h-0 lg:flex-1">
        {/* Capped: unbounded, 30 decks make this column ~9,500px tall. At lg+ it fills the
            lane its parent sized, and `overscroll-contain` stops a scroll that reaches the end
            here from continuing into the page — which is what made the two lanes move together. */}
        {/* Only a scroller from lg up, where it is a fixed sidebar lane. Below that the panel
            sits above the deck in normal page flow: giving it its own capped scroller meant you
            scrolled the list, hit its end, and the page stopped — with the deck still below and
            out of reach. */}
        <div className="lg:max-h-[calc(100vh-13rem)] lg:flex-1 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:pr-1">
          <DeckList {...deckListProps} />
        </div>

        {deckListProps.decks.length > 0 ? (
          <button
            type="button"
            onClick={() => setIsAllDecksOpen(true)}
            className="view-all-decks mt-3 w-full min-h-11 flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-surface-1 border border-line text-xs font-semibold text-fg-secondary hover:bg-surface-2 transition-colors"
          >
            <LuLayoutGrid className="text-xs shrink-0" />
            {t('deck.viewAllDecks')}
          </button>
        ) : null}
      </div>

      {isAllDecksOpen ? <AllDecksModal {...deckListProps} onClose={() => setIsAllDecksOpen(false)} /> : null}
    </div>
  );
}

export default SavedDecksPanel;
