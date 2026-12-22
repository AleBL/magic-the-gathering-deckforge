import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuPencil } from 'react-icons/lu';
import { useDeckStore } from '../../store/useDeckStore';
import { Deck, DeckFormat } from '../../types/Deck';
import { DeckFormatType, DeckZone } from '../../types/enums';
import { DECK_FORMAT_OPTIONS } from '../../constants/deckFormats';
import { AutosaveIndicator } from './AutosaveIndicator';
import { FinishEditingButton } from './FinishEditingButton';
import { FormatChip } from './FormatChip';
import { resolveDeckCoverArt } from '../../utils/deckCover';
import { getCardImageUrl } from '../../utils/deckGrouping';
import { requiredDeckSize } from '../../utils/deckValidator';
import { Card } from '../../types/Card';

/**
 * The two deck-preview headers. They stay separate on purpose: beyond sitting in the same slot
 * they have nothing in common — one names a stored deck, the other describes the state of a
 * deck that has no name yet.
 */

interface SavedDeckHeaderProps {
  deck: Deck;
  /** The deck's verdict for its format, shown on a chip beside the name. */
  isValid: boolean;
}

/** The card a deck is pictured by: its commander, else its first creature, else its first spell. */
function frontispieceCard(cards: Card[]): Card | undefined {
  return (
    cards.find((card) => card.isCommander) ??
    cards.find((card) => card.type_line?.includes('Creature')) ??
    cards.find((card) => !card.type_line?.includes('Land'))
  );
}

/**
 * A stored deck: its name on one line, its format and verdict on a chip and its size under it,
 * and its cover art fading in behind the header. Nothing here edits it: name, format and cards
 * all change in the editor behind the one Edit button. A pencil that opened a name/format dialog
 * sat beside that button, two ways to "edit" one deck.
 */
export function SavedDeckHeader({ deck, isValid }: SavedDeckHeaderProps) {
  const { t } = useTranslation();
  const cover = resolveDeckCoverArt(deck);
  const size = requiredDeckSize(deck.format);
  const mainCount = deck.cards.filter((card) => (card.zone ?? DeckZone.MAIN) === DeckZone.MAIN).length;
  const featured = frontispieceCard(deck.cards);
  const featuredImage = featured ? getCardImageUrl(featured) : '';

  return (
    <>
      {cover ? (
        <div
          className="deck-header-cover art-fade-right"
          style={{ backgroundImage: `url(${cover})` }}
          aria-hidden="true"
        />
      ) : null}
      <div className={`flex min-w-0 items-start gap-4 ${featuredImage ? 'deck-header-plate' : ''}`}>
        {/* The frontispiece: the commander, else the first creature, beside the title as a
            book's plate faces its title page. From sm, and gone once the header is pinned. */}
        {featuredImage ? <img src={featuredImage} alt="" className="deck-frontispiece" loading="lazy" /> : null}
        <div className="min-w-0 flex-1">
          <h3 className="deck-title deck-title-line min-w-0 break-words" title={deck.name}>
            {deck.name}
          </h3>
          <div className="deck-header-meta mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
            <FormatChip format={deck.format || DeckFormatType.FREEFORM} isValid={isValid} size="large" />
            <span className="text-sm text-fg-muted">
              {mainCount < size
                ? t('deck.cardCountOf', { count: mainCount, size })
                : t('deck.cardCount', { count: deck.cards.length })}
            </span>
          </div>
        </div>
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
        <LuPencil className="text-xs" aria-hidden="true" />
      </button>
    </div>
  );
}

/** The open deck's format, changed in place beside its name, where the rest of it is edited. */
function DeckFormatPicker() {
  const { t } = useTranslation();
  const format = useDeckStore((state) => state.editingDeck.deckFormat);
  const updateDeckFormat = useDeckStore((state) => state.updateDeckFormat);
  const id = useId();

  return (
    <span className="flex items-center gap-1.5">
      <label htmlFor={id} className="sr-only">
        {t('validation.format')}
      </label>
      <select
        id={id}
        value={format || DeckFormatType.FREEFORM}
        onChange={(event) => updateDeckFormat(event.target.value as DeckFormat)}
        className="cursor-pointer rounded-md border border-line-strong bg-surface-1 py-0.5 pl-2 pr-1 text-sm font-semibold text-fg hover:bg-surface-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-focus"
      >
        {DECK_FORMAT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {t(option.labelKey)}
          </option>
        ))}
      </select>
    </span>
  );
}

interface WorkingDeckHeaderProps {
  /** Set while a saved deck is open for editing; drives the "editing" wording. */
  isEditing: boolean;
  cardCount: number;
  /** The open deck's name; the header shows it instead of a bare card count. */
  deckName?: string;
}

/** The deck being built: either editing a saved deck, or an unnamed temporary one. */
export function WorkingDeckHeader({ isEditing, cardCount, deckName }: WorkingDeckHeaderProps) {
  const { t } = useTranslation();

  if (isEditing) {
    return (
      <>
        <div className="deck-edit-name flex min-w-0 items-center justify-between gap-3">
          <EditableDeckName name={deckName || t('deck.unnamedDeck')} />
          <FinishEditingButton className="shrink-0 max-lg:hidden" />
        </div>
        <div className="deck-edit-meta flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-fg-muted leading-snug">
          <DeckFormatPicker />
          {/* The point travels with its text, so a wrapped line never ends on a lone "•". */}
          <span>
            <span aria-hidden="true">• </span>
            {cardCount > 0 ? t('deck.cardCount', { count: cardCount }) : t('deck.emptyEditingHint')}
          </span>
          <span className="inline-flex items-center gap-1">
            <span aria-hidden="true">•</span>
            <AutosaveIndicator />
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
