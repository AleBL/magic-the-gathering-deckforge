import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { LuPlus } from 'react-icons/lu';
import { GrimoireIcon } from '../icons';
import { db } from '../../db/database';
import { useDeckStore } from '../../store/useDeckStore';
import { flushDeckWrite } from '../../store/deckAutosave';
import { DeckFormatType } from '../../types/enums';
import { MenuButton, MenuButtonItem } from '../ui/MenuButton';

const RECENT_TARGETS = 6;

/**
 * Where "Add" puts a card, always in view at the top of the search page: the deck being edited, or a new
 * deck that the first add would start. The button only said "Add"; the deck was in its accessible
 * name and in a toast after the click. Its menu switches the target to another recent deck.
 */
export function SearchAddTarget() {
  const { t } = useTranslation();
  const targetId = useDeckStore((state) => state.editingDeck.deckId);
  const targetName = useDeckStore((state) => state.editingDeck.deckName);
  const loadDeckToEdit = useDeckStore((state) => state.loadDeckToEdit);
  const cancelEdit = useDeckStore((state) => state.cancelEdit);
  const decks = useLiveQuery(() => db.decks.toArray());

  const items = useMemo<MenuButtonItem[]>(() => {
    const recent = [...(decks ?? [])]
      .filter((deck) => deck.id !== targetId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, RECENT_TARGETS);
    const switchTo: MenuButtonItem[] = recent.map((deck) => ({
      key: deck.id,
      label: deck.name,
      icon: <GrimoireIcon aria-hidden="true" />,
      onSelect: () => {
        // The deck being edited is written first, so switching never loses its last change.
        void flushDeckWrite().then(() =>
          loadDeckToEdit(
            deck.id,
            deck.name,
            deck.format || DeckFormatType.FREEFORM,
            deck.cards,
            deck.notes,
            deck.relatedTokens
          )
        );
      }
    }));
    const startNew: MenuButtonItem[] = targetId
      ? [
          {
            key: 'new',
            label: t('search.addTargetNew'),
            icon: <LuPlus aria-hidden="true" />,
            onSelect: () => {
              void flushDeckWrite().then(() => cancelEdit());
            }
          }
        ]
      : [];
    return [...switchTo, ...startNew];
  }, [decks, targetId, loadDeckToEdit, cancelEdit, t]);

  const label = targetId ? targetName || t('deck.unnamedDeck') : t('search.addTargetNewDeck');

  return (
    <div className="search-add-target">
      <span className="whitespace-nowrap text-fg-secondary">{t('search.addTargetLabel')}</span>
      {items.length > 0 ? (
        <MenuButton
          label={label}
          icon={<GrimoireIcon aria-hidden="true" />}
          items={items}
          buttonClassName="search-add-target-deck"
          labelClassName="truncate"
        />
      ) : (
        <span className="search-add-target-deck">
          <GrimoireIcon aria-hidden="true" />
          <span className="truncate">{label}</span>
        </span>
      )}
    </div>
  );
}
