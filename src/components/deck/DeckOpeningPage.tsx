import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { LuPlus } from 'react-icons/lu';
import { ImportIcon, SparkleIcon } from '../icons';
import { dispatchPendingAction } from '../../hooks/usePendingAction';
import { Deck } from '../../types/Deck';
import { DeckFormatType } from '../../types/enums';
import { cardArtCrop, coverStyle, deckCloth, resolveDeckCoverCard } from '../../utils/deckCover';
import { deckColorIdentity } from '../../utils/deckSuggestions';
import { validateDeck } from '../../utils/deckValidator';
import { CardArt } from '../card/CardArt';
import { ColorPips } from './ColorPips';
import { deckCount } from './deckCount';
import { FormatChip } from './FormatChip';
import { BackupReminder } from '../settings/BackupReminder';

interface DeckOpeningPageProps {
  decks: Deck[];
  onSelectDeck: (deck: Deck) => void;
  onNewDeck: () => void;
}

/** The fourth shows only where the row has room for it (`.deck-opening-recent`). */
const RECENT_COUNT = 4;

/**
 * The right page when no deck is open. It used to read "No deck open" over "Your deck is empty",
 * with Cards, Analysis and Notes tabs that led nowhere, while the decks were listed beside it.
 * Now it offers the latest decks by their covers and the three ways to start one.
 */
export function DeckOpeningPage({ decks, onSelectDeck, onNewDeck }: DeckOpeningPageProps) {
  const { t } = useTranslation();
  const recent = useMemo(
    () => [...decks].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, RECENT_COUNT),
    [decks]
  );

  const starts = [
    { key: 'new', icon: <LuPlus />, title: t('deck.newDeck'), note: t('deck.openingNewNote'), onClick: onNewDeck },
    {
      key: 'import',
      icon: <ImportIcon />,
      title: t('deck.openingImport'),
      note: t('deck.openingImportNote'),
      onClick: () => dispatchPendingAction('import-deck-text')
    },
    {
      key: 'sample',
      icon: <SparkleIcon />,
      title: t('deck.trySampleDeck'),
      note: t('deck.openingSampleNote'),
      onClick: () => dispatchPendingAction('import-sample-deck')
    }
  ];

  return (
    <section className="deck-opening" aria-labelledby="deck-opening-title">
      {/* Below lg the contents page above already lists every deck, latest first: this page
          keeps only the ways to start one there. */}
      <h3
        id="deck-opening-title"
        className={`deck-title deck-opening-title ${recent.length > 0 ? 'max-lg:sr-only' : ''}`}
      >
        {recent.length > 0 ? t('deck.openingTitle') : t('deck.openingTitleFirst')}
      </h3>

      {recent.length > 0 ? (
        <>
          <h4 className="deck-group-heading mt-6 max-lg:hidden!">
            <span className="section-label">{t('deck.openingRecent')}</span>
          </h4>
          <ul className="deck-opening-recent max-lg:hidden!">
            {recent.map((deck) => {
              const cover = resolveDeckCoverCard(deck);
              const format = deck.format || DeckFormatType.FREEFORM;
              return (
                <li key={deck.id} className="deck-book">
                  <button
                    type="button"
                    className="deck-box deck-box-cover deck-opening-tile"
                    data-deck={deck.id}
                    data-cloth={deckCloth(deck.cards)}
                    onClick={() => onSelectDeck(deck)}
                  >
                    <span className="deck-box-art" aria-hidden="true">
                      {cardArtCrop(cover) ? (
                        <CardArt card={cover} className="deck-box-art-image" style={coverStyle(deck)} />
                      ) : null}
                    </span>
                    <span className="deck-box-body">
                      <span className="deck-box-title-compact">{deck.name}</span>
                      <span className="deck-list-item-meta">
                        <ColorPips colors={deckColorIdentity(deck.cards)} />
                        <span className="deck-box-count">{deckCount(deck, t)}</span>
                        <FormatChip format={format} isValid={validateDeck(deck.cards, format).isValid} />
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}

      {/* With no deck yet the page's title already says "Start a deck"; a section of the same
          name under it read as a stutter. */}
      {recent.length > 0 ? (
        <h4 className="deck-group-heading mt-8 max-lg:mt-2">
          <span className="section-label">{t('deck.openingStart')}</span>
        </h4>
      ) : null}
      <ul
        className={`deck-opening-starts ${recent.length > 0 ? '' : 'mt-6'}`}
        data-books={recent.length === 0 || undefined}
      >
        {starts.map((start) => (
          <li key={start.key}>
            <button type="button" className="deck-opening-start" data-start={start.key} onClick={start.onClick}>
              <span className="deck-opening-start-icon" aria-hidden="true">
                {start.icon}
              </span>
              <span>
                <span className="deck-opening-start-title">{start.title}</span>
                <span className="deck-opening-start-note">{start.note}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <BackupReminder />
      <p className="deck-opening-note">{t('validation.savedLocationNote')}</p>
    </section>
  );
}
