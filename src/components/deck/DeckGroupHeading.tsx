import { useTranslation } from 'react-i18next';
import { translateGroupTitle } from '../../utils/deckGrouping';
import { TypeEmblem } from '../icons';

/** A group's emblem, name and number of cards. */
export function DeckGroupHeading({ title, count }: { title: string; count: number }) {
  const { t } = useTranslation();
  return (
    <h4 className="deck-group-heading">
      <TypeEmblem type={title} />
      <span className="section-label">{translateGroupTitle(title, t)}</span>
      <span className="section-count">{count}</span>
    </h4>
  );
}
