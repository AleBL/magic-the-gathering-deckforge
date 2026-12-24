import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import '../../../plugins/i18n';
import i18n from '../../../plugins/i18n';
import { ActiveFilterChips } from '../ActiveFilterChips';
import { EMPTY_SEARCH_FILTERS } from '../../../constants';
import { SearchFilters } from '../../../types';

const withFilters = (overrides: Partial<SearchFilters>): SearchFilters => ({ ...EMPTY_SEARCH_FILTERS, ...overrides });

describe('ActiveFilterChips', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('shows nothing while no advanced filter is set', () => {
    const { container } = render(
      <ActiveFilterChips
        filters={withFilters({ colors: ['R'] })}
        setFilters={vi.fn()}
        ownership="all"
        onOwnershipChange={vi.fn()}
      />
    );
    // Colour has its own button in view; it is not repeated as a chip.
    expect(container).toBeEmptyDOMElement();
  });

  it('names each filter and removes only the one clicked', () => {
    const setFilters = vi.fn();
    render(
      <ActiveFilterChips
        filters={withFilters({ rarity: 'rare', cmc: '7+', text: 'draw a card' })}
        setFilters={setFilters}
        ownership="all"
        onOwnershipChange={vi.fn()}
      />
    );

    expect(screen.getByRole('button', { name: 'Remove filter: Rare' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Mana value 7\+/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /draw a card/ }));

    const update = setFilters.mock.calls[0][0] as (prev: SearchFilters) => SearchFilters;
    const next = update(withFilters({ rarity: 'rare', cmc: '7+', text: 'draw a card' }));
    expect(next.text).toBe('');
    expect(next.rarity).toBe('rare');
    expect(next.cmc).toBe('7+');
  });

  it('clears the ownership filter with its own chip, and everything with "Clear all"', () => {
    const setFilters = vi.fn();
    const onOwnershipChange = vi.fn();
    render(
      <ActiveFilterChips
        filters={withFilters({ keyword: 'flying' })}
        setFilters={setFilters}
        ownership="owned"
        onOwnershipChange={onOwnershipChange}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Remove filter: Owned' }));
    expect(onOwnershipChange).toHaveBeenCalledWith('all');

    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(setFilters).toHaveBeenCalledWith(EMPTY_SEARCH_FILTERS);
  });
});
