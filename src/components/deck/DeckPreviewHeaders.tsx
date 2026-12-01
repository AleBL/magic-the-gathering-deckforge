import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuFileText, LuPencil, LuZap } from 'react-icons/lu';
import { useDeckStore } from '../../store/useDeckStore';
import { Deck } from '../../types/Deck';
import { formatLabelKey } from '../../utils/formatLabel';
import { AutosaveIndicator } from './AutosaveIndicator';

/**
 * The two deck-preview headers. They stay separate on purpose: beyond sitting in the same slot
 * they have nothing in common — one names a stored deck, the other describes the state of a
 * deck that has no name yet.
 */

interface SavedDeckHeaderProps {
  deck: Deck;
  onEditInfo?: (deck: Deck) => void;
}

/** A stored deck: its name, an edit affordance, and the format/size it was saved with. */
export function SavedDeckHeader({ deck, onEditInfo }: SavedDeckHeaderProps) {
  const { t } = useTranslation();

  return (
    <>
      <div className="flex items-center gap-2 min-w-0">
        <h3 className="text-fg text-xl font-semibold transition-colors duration-300 flex items-center gap-2 min-w-0">
          <LuFileText className="text-accent shrink-0" />
          <span className="truncate">{deck.name}</span>
        </h3>
        {onEditInfo ? (
          <button
            type="button"
            onClick={() => onEditInfo(deck)}
            className="shrink-0 flex items-center justify-center w-8 h-8 rounded-lg text-fg-muted hover:text-accent hover:bg-accent-soft transition cursor-pointer"
            title={t('deck.editDeckInfo')}
            aria-label={t('deck.editDeckInfo')}
          >
            <LuPencil className="text-xs" />
          </button>
        ) : null}
      </div>
      <div className="flex items-center gap-2 mt-1">
        <span className="text-muted">
          {t('validation.format')}: <span className="font-semibold text-fg">{t(formatLabelKey(deck.format))}</span>
        </span>
        <span className="text-muted">•</span>
        <span className="text-muted">{t('deck.cardCount', { count: deck.cards.length })}</span>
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
        className="w-full min-w-0 rounded-md border border-line-strong bg-surface-1 px-2 py-0.5 text-xl font-serif font-semibold text-fg focus:border-focus focus:outline-none focus:ring-2 focus:ring-focus/40"
      />
    );
  }

  return (
    <div className="flex items-center gap-1 min-w-0">
      <h3 className="text-fg text-xl font-serif font-semibold transition-colors duration-300 text-left truncate">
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
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-0.5">
          <span className="editing-mode-badge">
            <LuZap className="text-[11px] shrink-0" />
            {t('deck.activeEditingMode')}
          </span>
          {/* The toolbar that says "saved" on wider screens is hidden on phones. */}
          <span className="sm:hidden">
            <AutosaveIndicator />
          </span>
        </div>
        <EditableDeckName name={deckName || t('deck.unnamedDeck')} />
        <p className="text-sm text-fg-muted text-left leading-snug">
          {cardCount > 0 ? t('deck.cardCount', { count: cardCount }) : t('deck.addCardsMessage')}
        </p>
      </>
    );
  }

  return (
    <>
      {/* Autosave: a workspace with cards is always a deck, so this is only the empty state. */}
      <h3 className="text-fg text-xl font-serif font-semibold transition-colors duration-300 text-left">
        {t('deck.noDeckOpen')}
      </h3>
    </>
  );
}
