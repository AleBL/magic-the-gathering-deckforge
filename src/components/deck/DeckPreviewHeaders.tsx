import { ReactNode, useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuChevronLeft } from 'react-icons/lu';
import { PencilIcon } from '../icons';
import { useDeckStore } from '../../store/useDeckStore';
import { Deck, DeckFormat } from '../../types/Deck';
import { DeckFormatType } from '../../types/enums';
import { DECK_FORMAT_OPTIONS } from '../../constants/deckFormats';
import { AutosaveIndicator } from './AutosaveIndicator';
import { FinishEditingButton } from './FinishEditingButton';
import { FormatChip } from './FormatChip';
import { coverStyle, resolveDeckCoverArt } from '../../utils/deckCover';
import { DeckFacts, DeckFactsLine } from './DeckFacts';
import { DeckHeaderArt } from './DeckHeaderArt';
import { requiredDeckSize } from '../../utils/deckValidator';
import { mainDeckOf } from '../../utils/sampleHand';
import { deckColorIdentity } from '../../utils/deckSuggestions';
import { dispatchPendingAction } from '../../hooks/usePendingAction';
import { ColorPips } from './ColorPips';
import type { AnalysisChapter } from '../stats/analysisChapters';

/**
 * The two deck-preview headers. They stay separate on purpose: beyond sitting in the same slot
 * they have nothing in common — one names a stored deck, the other describes the state of a
 * deck that has no name yet.
 */

interface SavedDeckHeaderProps {
  deck: Deck;
  /** The deck's verdict for its format, shown on a chip beside the name. */
  isValid: boolean;
  /** Over the analysis and the notes the identity is one line, without the art. */
  compact?: boolean;
  /** What is wrong with the deck and what is missing from the collection, beside the art. */
  notices?: ReactNode;
  onClose?: () => void;
  onOpenChapter?: (chapter: AnalysisChapter) => void;
}

/**
 * A stored deck: its cover art soaking into the page, and beside it (under it on a phone) its name,
 * its colors, its format and verdict on a chip and its size. Nothing here edits it: name, format and
 * cards all change in the editor behind the one Edit button. A pencil that opened a name/format
 * dialog sat beside that button, two ways to "edit" one deck.
 */
export function SavedDeckHeader({
  deck,
  isValid,
  compact = false,
  notices,
  onClose,
  onOpenChapter
}: SavedDeckHeaderProps) {
  const { t } = useTranslation();
  const hasArt = !compact && Boolean(resolveDeckCoverArt(deck));
  const size = requiredDeckSize(deck.format);
  const mainCount = mainDeckOf(deck.cards).length;

  return (
    <>
      {hasArt ? <DeckHeaderArt deck={deck} /> : null}
      {!compact && deck.cards.length > 0 ? <DeckFacts cards={deck.cards} onOpenChapter={onOpenChapter} /> : null}
      <div className="deck-header-id">
        {onClose ? (
          <button type="button" className="deck-back max-lg:hidden!" onClick={onClose}>
            <LuChevronLeft aria-hidden="true" />
            {t('common.decksTab')}
          </button>
        ) : null}
        <h3 className="deck-title deck-title-line min-w-0 break-words" title={deck.name}>
          {deck.name}
        </h3>
        <div className="deck-header-meta mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <ColorPips colors={deckColorIdentity(deck.cards)} />
          <FormatChip format={deck.format || DeckFormatType.FREEFORM} isValid={isValid} size="large" />
          <span className="deck-header-count text-sm text-fg-muted">
            {mainCount < size
              ? t('deck.cardCountOf', { count: mainCount, size })
              : t('deck.cardCount', { count: mainCount })}
            {deck.cards.length > mainCount ? (
              <span className="deck-header-extra">
                {' '}
                {t('deck.cardsBeside', { count: deck.cards.length - mainCount })}
              </span>
            ) : null}
            <DeckFactsLine cards={deck.cards} />
          </span>
        </div>
        {notices}
      </div>
    </>
  );
}

/**
 * The open deck's name, renamed in place. Every deck starts as "Unnamed deck" on its first
 * card, and renaming used to mean leaving the editor for the library's edit dialog, so the
 * library filled with decks of the same name. Autosave stores the new name like any change.
 */
function EditableDeckName({ name }: { name: string }) {
  const { t } = useTranslation();
  const updateDeckName = useDeckStore((state) => state.updateDeckName);
  const [draft, setDraft] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const isEditing = draft !== null;

  useEffect(() => {
    if (isEditing) inputRef.current?.select();
  }, [isEditing]);

  if (isEditing) {
    const commit = () => {
      const next = draft.trim();
      if (next && next !== name) updateDeckName(next);
      setDraft(null);
    };
    return (
      <input
        ref={inputRef}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            commit();
          } else if (event.key === 'Escape') {
            // Cancels the rename only, not whatever else Escape closes.
            event.preventDefault();
            event.stopPropagation();
            setDraft(null);
          }
        }}
        aria-label={t('deck.deckNamePlaceholder')}
        maxLength={80}
        className="w-full min-w-0 rounded-md border border-line-strong bg-surface-1 px-2 py-0.5 text-deck-name font-display text-fg focus:border-focus focus:outline-none focus:ring-2 focus:ring-focus/40"
      />
    );
  }

  // One line, as the saved deck's name: the header gives it the pane's whole width, so only a
  // name longer than the pane ends in "…", and the full name is on hover.
  return (
    <div className="flex items-center gap-1 min-w-0">
      <h3 className="deck-title deck-title-line min-w-0 break-words" title={name}>
        {name}
      </h3>
      <button
        type="button"
        onClick={() => setDraft(name)}
        className="shrink-0 flex items-center justify-center w-8 h-8 rounded-lg text-fg-muted hover:text-accent hover:bg-accent-soft transition cursor-pointer"
        title={t('deck.renameDeck')}
        aria-label={t('deck.renameDeck')}
      >
        <PencilIcon className="text-xs" aria-hidden="true" />
      </button>
    </div>
  );
}

/** The formats under the size of deck they ask for: 60 cards, 100, or none. */
const FORMAT_GROUPS = [60, 100, 0].map(
  (size) => [size, DECK_FORMAT_OPTIONS.filter(({ value }) => requiredDeckSize(value) === size)] as const
);

/** The open deck's format, changed in place beside its name, where the rest of it is edited. */
function DeckFormatPicker() {
  const { t } = useTranslation();
  const format = useDeckStore((state) => state.editingDeck.deckFormat);
  const updateDeckFormat = useDeckStore((state) => state.updateDeckFormat);
  const id = useId();

  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <label htmlFor={id} className="sr-only">
        {t('validation.format')}
      </label>
      <select
        data-pick="format"
        id={id}
        value={format || DeckFormatType.FREEFORM}
        onChange={(event) => updateDeckFormat(event.target.value as DeckFormat)}
      >
        {FORMAT_GROUPS.map(([size, options]) => (
          <optgroup key={size} label={size ? t('deck.formatSize', { size }) : t('deck.formatNoRules')}>
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.labelKey)}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </span>
  );
}

interface WorkingDeckHeaderProps {
  /** Set while a saved deck is open for editing; drives the "editing" wording. */
  isEditing: boolean;
  /** The main deck's size; the zone tabs below count the rest. */
  cardCount: number;
  /** The open deck's name; the header shows it instead of a bare card count. */
  deckName?: string;
  /** What the edited deck's cover is resolved from. */
  cover?: Pick<Deck, 'cards' | 'coverCardId' | 'coverFocus'>;
}

/** The deck being built: either editing a saved deck, or an unnamed temporary one. */
export function WorkingDeckHeader({ isEditing, cardCount, deckName, cover }: WorkingDeckHeaderProps) {
  const { t } = useTranslation();
  const coverArt = cover && resolveDeckCoverArt(cover);

  if (isEditing) {
    return (
      <>
        {coverArt ? (
          <button
            type="button"
            className="deck-edit-cover"
            onClick={() => dispatchPendingAction('cover-selected-deck')}
            title={t('deck.setCover')}
            aria-label={t('deck.setCover')}
          >
            <img src={coverArt} alt="" style={coverStyle(cover)} />
          </button>
        ) : null}
        <div className="deck-edit-name flex min-w-0 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-1.5">
            <EditableDeckName name={deckName || t('deck.unnamedDeck')} />
            <AutosaveIndicator />
          </div>
          <FinishEditingButton className="shrink-0 max-lg:hidden" />
        </div>
        <div className="deck-edit-meta flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-fg-muted leading-snug">
          <DeckFormatPicker />
          {/* The point travels with its text, so a wrapped line never ends on a lone "•". From lg the
              zone tabs under it give the same count, and the format needs the width. */}
          <span className={cardCount > 0 ? 'lg:hidden' : undefined}>
            <span aria-hidden="true">• </span>
            {cardCount > 0 ? t('deck.cardCount', { count: cardCount }) : t('deck.emptyEditingHint')}
          </span>
        </div>
      </>
    );
  }

  return (
    <>
      {/* Autosave: a workspace with cards is always a deck, so this is only the empty state. */}
      <h3 className="deck-title">{t('deck.noDeckOpen')}</h3>
    </>
  );
}
