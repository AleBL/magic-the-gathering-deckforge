import { useTranslation } from 'react-i18next';
import { GrimoireIcon } from '../icons';
import DeckList, { DeckListProps } from './DeckList';
import { CloseButton, Dialog } from '../ui/Dialog';

interface AllDecksModalProps extends DeckListProps {
  onClose: () => void;
}

/**
 * Every saved deck in a grid, with the sidebar's actions. The sidebar lane fits one deck
 * per row, which turns 30 decks into ~13 screens of scrolling; this is the wide view.
 *
 * Single click selects (the sidebar behind updates); double click selects and closes.
 */
function AllDecksModal({ onClose, ...deckListProps }: AllDecksModalProps) {
  const { t } = useTranslation();

  return (
    <Dialog
      onClose={onClose}
      aria-labelledby="all-decks-title"
      className="modal-container w-full max-w-6xl max-h-[85vh] flex flex-col animate-fadeIn"
    >
      <div className="flex items-center justify-between mb-4 shrink-0">
        <h3 id="all-decks-title" className="modal-title">
          <GrimoireIcon aria-hidden="true" />
          {t('deck.savedDecks')} ({deckListProps.decks.length})
        </h3>
        <CloseButton onClick={onClose} />
      </div>

      <div className="flex-1 overflow-y-auto min-h-0 pr-1">
        {/* Double-click picks the deck and closes: a single click only previews the choice,
              which left the modal open on top of the deck you had just selected. */}
        <DeckList
          {...deckListProps}
          layout="grid"
          hideHeading
          onActivateDeck={(deck) => {
            deckListProps.onSelectDeck(deck);
            onClose();
          }}
        />
      </div>
    </Dialog>
  );
}

export default AllDecksModal;
