import type { ComponentProps } from 'react';
import type { ViewMode } from '../../hooks/useDeckPreviewState';
import DeckCardList from './DeckCardList';
import DeckStackView from './DeckStackView';

export interface DeckCardsProps extends Omit<ComponentProps<typeof DeckCardList>, 'viewMode'> {
  viewMode: ViewMode;
}

/** A deck's cards in its view: piles on a table, a list or a grid. */
export function DeckCards({ viewMode, commanders, onToggleCommander, ...cards }: DeckCardsProps) {
  return viewMode === 'stack' ? (
    <DeckStackView {...cards} />
  ) : (
    <DeckCardList {...cards} viewMode={viewMode} commanders={commanders} onToggleCommander={onToggleCommander} />
  );
}
