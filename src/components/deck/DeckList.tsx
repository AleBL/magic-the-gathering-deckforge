import { useMemo, useState } from 'react';
import { hasTag, tagsInUse } from '../../utils/deckTags';
import { plainText } from '../../utils/plainText';
import { useTranslation } from 'react-i18next';
import { LuPlus } from 'react-icons/lu';
import { ExportIcon, GrimoireIcon, ImportIcon, SearchIcon } from '../icons';
import { MenuButton } from '../ui/MenuButton';
import { dispatchPendingAction } from '../../hooks/usePendingAction';
import { Deck, DeckFormat } from '../../types/Deck';
import { DeckListItem } from '../deck/DeckListItem';

type DeckSort = 'recent' | 'name' | 'format';

/** Below this many decks the list fits at a glance and the tools would be noise. */
const TOOLS_FROM = 5;

function sortDecks(decks: Deck[], sort: DeckSort): Deck[] {
  const copy = [...decks];
  if (sort === 'name') return copy.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 'format')
    return copy.sort((a, b) => (a.format ?? '').localeCompare(b.format ?? '') || a.name.localeCompare(b.name));
  return copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export interface DeckListProps {
  decks: Deck[];
  selectedDeckId: string | null;
  editingDeckId: string | null;
  onSelectDeck: (deck: Deck) => void;
  /** Double-click / Enter: select and commit. The all-decks modal closes itself with it. */
  onActivateDeck?: (deck: Deck) => void;
  onEditDeck: (
    id: string,
    name: string,
    format: DeckFormat,
    cards: Deck['cards'],
    notes?: string,
    relatedTokens?: Deck['relatedTokens']
  ) => void;
  onExportDeck: (deck: Deck) => void;
  onDuplicateDeck: (deck: Deck) => void;
  onNewFromDeck: (deck: Deck) => void;
  onDeleteDeck: (deck: Deck) => void;
  onChangeCover: (deck: Deck) => void;
  onCompareDeck?: (deck: Deck) => void;
  onEditDeckTags?: (deck: Deck) => void;
  /** `column` for the 300px sidebar lane; `grid` for the all-decks modal. */
  layout?: 'column' | 'grid';
  /** The modal supplies its own dialog title, so the list's heading would repeat it. */
  hideHeading?: boolean;
}

function DeckList({
  decks,
  selectedDeckId,
  editingDeckId,
  onSelectDeck,
  onActivateDeck,
  onEditDeck,
  onExportDeck,
  onDuplicateDeck,
  onNewFromDeck,
  onDeleteDeck,
  onChangeCover,
  onCompareDeck,
  onEditDeckTags,
  layout = 'column',
  hideHeading = false
}: DeckListProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<DeckSort>('recent');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const libraryTags = useMemo(() => tagsInUse(decks), [decks]);
  const showTools = decks.length >= TOOLS_FROM;
  const importMenu = (
    <MenuButton
      label={t('deck.importExport')}
      shownLabel={t('deck.importShort')}
      icon={<ImportIcon aria-hidden="true" />}
      buttonClassName="secondary-button h-9 px-3 text-sm whitespace-nowrap"
      items={[
        {
          key: 'text',
          label: t('deck.importTextList'),
          icon: <ImportIcon aria-hidden="true" />,
          onSelect: () => dispatchPendingAction('import-deck-text')
        },
        {
          key: 'file',
          label: t('deck.importDeckFile'),
          icon: <ImportIcon aria-hidden="true" />,
          onSelect: () => dispatchPendingAction('import-deck-file')
        },
        {
          key: 'export-all',
          label: t('deck.exportAllDecks'),
          icon: <ExportIcon aria-hidden="true" />,
          onSelect: () => dispatchPendingAction('export-all-decks'),
          disabled: decks.length === 0
        }
      ]}
    />
  );

  const visibleDecks = useMemo(() => {
    const needle = plainText(query);
    const matching = decks.filter(
      (deck) =>
        (!activeTag || hasTag(deck, activeTag)) &&
        (!needle ||
          plainText(deck.name).includes(needle) ||
          (deck.tags ?? []).some((tag) => plainText(tag).includes(needle)))
    );
    return sortDecks(matching, sort);
  }, [decks, query, sort, activeTag]);

  return (
    <div className={`deck-list-section deck-list-${layout}`}>
      {/* From lg up the list scrolls in its own lane: its name, search and tag filter stay
          pinned above the decks, so scrolling to the open deck never loses them. */}
      <div className="deck-list-pinned">
        {hideHeading ? null : (
          // The contents' name, at every width: below lg the list is a page of its own. Beside it,
          // the ways to add a deck, in view even while a deck is open (they used to live only in
          // a toolbar that disappeared as soon as one was).
          <div className="deck-list-heading flex">
            <h3 className="font-display text-xl leading-tight text-fg flex-1 min-w-min">
              {t('deck.savedDecks')} ({decks.length})
            </h3>
            <div className="flex shrink-0 gap-2">
              {showTools ? null : importMenu}
              <button
                type="button"
                className="secondary-button h-9 shrink-0 whitespace-nowrap px-3 text-sm"
                onClick={() => dispatchPendingAction('new-deck')}
                aria-label={t('deck.newDeck')}
              >
                <LuPlus aria-hidden="true" />
                {t('deck.newDeckShort')}
              </button>
            </div>
          </div>
        )}
        {showTools && (
          // On the contents page (lg+) the search takes its own line and the sort and the import
          // share the next: beside them it was cut to "Buscar de". Elsewhere they wrap as needed.
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <label
              className={`relative min-w-[10rem] flex-1 ${layout === 'column' ? 'max-sm:basis-full lg:basis-full' : ''}`}
            >
              <span className="sr-only">{t('deck.searchDecks')}</span>
              <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-fg-muted" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('deck.searchDecks')}
                className="h-10 w-full rounded-lg border border-line-strong bg-surface-1 pl-8 pr-2 text-sm text-fg placeholder:text-fg-muted"
              />
            </label>
            <label className={`shrink-0 ${layout === 'column' ? 'max-sm:min-w-[9rem] max-sm:flex-1 lg:flex-1' : ''}`}>
              <span className="sr-only">{t('deck.sortDecks')}</span>
              <select
                data-pick="sort"
                value={sort}
                onChange={(event) => setSort(event.target.value as DeckSort)}
                className="w-full"
              >
                <option value="recent">{t('deck.sortRecent')}</option>
                <option value="name">{t('deck.sortName')}</option>
                <option value="format">{t('deck.sortFormat')}</option>
              </select>
            </label>
            {hideHeading ? null : <div>{importMenu}</div>}
          </div>
        )}
        {libraryTags.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label={t('deckTags.filter')}>
            {[null, ...libraryTags].map((tag) => {
              const isActive = activeTag === tag;
              return (
                <button
                  key={tag ?? 'all'}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveTag(tag)}
                  className={`rounded-full border px-2.5 py-0.5 text-xs transition-colors ${
                    isActive
                      ? 'border-select bg-select-soft text-fg'
                      : 'border-line text-fg-secondary hover:bg-surface-2'
                  }`}
                >
                  {tag ?? t('deckTags.all')}
                </button>
              );
            })}
          </div>
        )}
      </div>
      {/* `column` is the sidebar lane at lg+, but below lg the same list expands to the full
          page width behind the "Saved decks" toggle, where it pairs up and stays text only.
          `grid` is the all-decks shelf: covers, four across on a wide dialog. */}
      <div
        className={
          layout === 'grid'
            ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-7'
            : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5'
        }
      >
        {decks.length === 0 ? (
          <div className="empty-deck-list-state group">
            <div className="empty-deck-list-state-bg" />
            <div className="empty-deck-list-state-icon-wrapper">
              <GrimoireIcon className="text-xl text-accent" />
            </div>
            <p className="text-sm font-semibold text-fg mb-1">{t('deck.noSavedDecks')}</p>
            <p className="text-xs text-fg-muted">{t('deck.noSavedDecksHint')}</p>
          </div>
        ) : visibleDecks.length === 0 ? (
          <p className="py-6 text-center text-sm text-fg-muted">{t('deck.noDecksMatch')}</p>
        ) : (
          visibleDecks.map((deck) => {
            const item = (
              <DeckListItem
                key={deck.id}
                deck={deck}
                isSelected={selectedDeckId === deck.id}
                isEditing={editingDeckId === deck.id}
                onSelect={onSelectDeck}
                onActivate={onActivateDeck}
                onEdit={onEditDeck}
                onExport={onExportDeck}
                onDuplicate={onDuplicateDeck}
                onNewFrom={onNewFromDeck}
                onDelete={onDeleteDeck}
                onChangeCover={onChangeCover}
                onCompare={decks.length > 1 ? onCompareDeck : undefined}
                onEditTags={onEditDeckTags}
                variant={layout === 'grid' ? 'cover' : 'entry'}
              />
            );
            // The pages under a book's cover, seen as it opens (.deck-book).
            return layout === 'grid' ? (
              <div key={deck.id} className="deck-book">
                {item}
              </div>
            ) : (
              item
            );
          })
        )}
      </div>
    </div>
  );
}

export default DeckList;
