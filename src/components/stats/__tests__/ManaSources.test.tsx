import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { ManaSources } from '../ManaSources';
import { useColorLabels } from '../colorLabels';
import { computeDeckStatistics } from '../../../utils/deckStatistics';
import { makeCard } from '../../../test/factories';

const land = (index: number, type: string) =>
  makeCard({ id: `${type}-${index}`, name: type, type_line: `Basic Land — ${type}`, mana_cost: '', cmc: 0 });
const spell = (index: number, color: string) =>
  makeCard({ id: `s-${color}-${index}`, type_line: 'Instant', mana_cost: `{${color}}{${color}}`, cmc: 2 });

const deck = [
  ...Array.from({ length: 20 }, (_, index) => land(index, 'Mountain')),
  ...Array.from({ length: 4 }, (_, index) => land(index, 'Plains')),
  ...Array.from({ length: 18 }, (_, index) => spell(index, 'R')),
  ...Array.from({ length: 18 }, (_, index) => spell(index, 'W'))
];

function Panel({ cards }: { cards: typeof deck }) {
  return <ManaSources stats={computeDeckStatistics(cards)} colorLabels={useColorLabels()} />;
}

describe('ManaSources', () => {
  it('says which color has enough lands and how many the other lacks', () => {
    render(<Panel cards={deck} />);
    const [white, red] = ['White', 'Red'].map((name) => screen.getByText(name).closest('li')!);

    expect(within(red).getByText('Enough')).toBeInTheDocument();
    expect(within(white).getByText(/^\d+ short$/)).toBeInTheDocument();
    expect(white.dataset.short).toBe('true');
  });

  it('shows nothing for a deck without colors', () => {
    const { container } = render(<Panel cards={[makeCard({ type_line: 'Artifact', mana_cost: '{1}', cmc: 1 })]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
