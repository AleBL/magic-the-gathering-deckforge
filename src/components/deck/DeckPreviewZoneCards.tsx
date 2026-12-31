import { ReactNode, useId } from 'react';
import { createPortal } from 'react-dom';
import { Card } from '../../types/Card';
import { DeckRelatedToken } from '../../types/Deck';
import { DeckZone } from '../../types/enums';
import DeckZoneTabs, { notesTabId, zoneTabId } from './DeckZoneTabs';
import DeckTokensTab from './DeckTokensTab';
import { DeckCards, type DeckCardsProps } from './DeckCards';

interface DeckPreviewZoneCardsProps extends Omit<DeckCardsProps, 'isTokenZone'> {
  readonly zoneCounts: { main: number; sideboard: number; maybeboard: number; tokens: number };
  readonly activeZone: DeckZone;
  readonly onZoneChange: (zone: DeckZone) => void;
  readonly activeCards: Card[];
  readonly deckRelatedTokens?: DeckRelatedToken[];
  readonly selectedDeckRelatedTokens?: DeckRelatedToken[];
  readonly onTokensLoaded: (tokens: DeckRelatedToken[]) => void;
  readonly onTokenClick: (card: Card | null) => void;
  /** In the editor the deck's notes are the last tab of the zones' row. */
  readonly notes?: { isOpen: boolean; onOpen: () => void; content: ReactNode };
  /** Shown in place of the cards while the deck has none. */
  readonly emptyState?: ReactNode;
  /** The end of the content tabs' row, where the zones go when it is on screen. */
  readonly zoneSlot?: HTMLElement | null;
}

/** Zone tabs plus the active zone's cards, in the deck's view. */
export function DeckPreviewZoneCards({
  zoneCounts,
  activeZone,
  onZoneChange,
  onUpdateCardZone,
  activeCards,
  deckRelatedTokens,
  selectedDeckRelatedTokens,
  onTokensLoaded,
  onTokenClick,
  isRemovable,
  notes,
  emptyState,
  zoneSlot,
  ...cards
}: DeckPreviewZoneCardsProps) {
  const isTokenZone = activeZone === 'tokens';
  const idPrefix = useId();
  const panelId = `${idPrefix}-zone-panel`;

  const zoneTabs = (
    <DeckZoneTabs
      mainCount={zoneCounts.main}
      sideCount={zoneCounts.sideboard}
      maybeCount={zoneCounts.maybeboard}
      tokensCount={zoneCounts.tokens}
      activeZone={activeZone}
      onZoneChange={onZoneChange}
      onUpdateCardZone={onUpdateCardZone}
      notes={notes}
      hideEmpty={!isRemovable}
      idPrefix={idPrefix}
      panelId={panelId}
    />
  );

  return (
    <>
      {zoneSlot ? createPortal(zoneTabs, zoneSlot) : <div className="deck-zone-row">{zoneTabs}</div>}
      <div
        role="tabpanel"
        id={panelId}
        aria-labelledby={notes?.isOpen ? notesTabId(idPrefix) : zoneTabId(idPrefix, activeZone)}
      >
        {notes?.isOpen ? (
          notes.content
        ) : emptyState ? (
          emptyState
        ) : (
          <>
            {isTokenZone ? (
              <DeckTokensTab
                cards={activeCards}
                cachedTokens={deckRelatedTokens || selectedDeckRelatedTokens}
                onTokensLoaded={onTokensLoaded}
                onTokenClick={onTokenClick}
                onlyHeader={true}
                isEditMode={isRemovable}
              />
            ) : null}
            <DeckCards
              {...cards}
              isRemovable={isRemovable}
              isTokenZone={isTokenZone}
              onUpdateCardZone={onUpdateCardZone}
            />
          </>
        )}
      </div>
    </>
  );
}
