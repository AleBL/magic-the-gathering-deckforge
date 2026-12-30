import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RarityCost } from '../RarityCost';
import { makeCard } from '../../../test/factories';

describe('RarityCost', () => {
  it('sets each rarity against its share of the price, and never rounds a real price to 0%', () => {
    render(
      <RarityCost
        cards={[
          makeCard({ rarity: 'mythic', prices: { usd: '99.70' } }),
          makeCard({ rarity: 'common', prices: { usd: '0.10' } }),
          makeCard({ rarity: 'common', prices: { usd: '0.20' } }),
          makeCard({ rarity: 'common', prices: {} })
        ]}
      />
    );
    const rows = screen.getAllByRole('listitem').map((row) => row.textContent);

    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatch(/Mythic.*1 card.*99\.70.*100%/);
    expect(rows[1]).toMatch(/Common.*3 cards.*0\.30.*<1%/);
  });
});
