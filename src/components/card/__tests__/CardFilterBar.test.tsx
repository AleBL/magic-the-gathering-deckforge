import { describe, expect, it } from 'vitest';
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from '../../../plugins/i18n';
import CardFilterBar from '../CardFilterBar';
import { EMPTY_SEARCH_FILTERS } from '../../../constants';
import { SearchFilters } from '../../../types';

function Harness() {
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_SEARCH_FILTERS);
  return (
    <>
      <CardFilterBar filters={filters} setFilters={setFilters} />
      <output data-testid="types">{filters.types.join(',')}</output>
    </>
  );
}

describe('CardFilterBar type menu', () => {
  // Below a wide row the eight type chips fold into one menu: it must name what it holds, so a
  // set filter never hides behind it, and stay open while several types are ticked.
  it('names the ticked types and keeps its list open between ticks', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const trigger = screen.getByRole('button', { name: i18n.t('search.typeMenu') });
    await user.click(trigger);
    await user.click(screen.getByRole('menuitemcheckbox', { name: i18n.t('search.creature') }));

    expect(screen.getByTestId('types')).toHaveTextContent('Creature');
    expect(
      screen.getByRole('button', { name: i18n.t('search.typeMenuOne', { name: i18n.t('search.creature') }) })
    ).toBeInTheDocument();

    const instant = screen.getByRole('menuitemcheckbox', { name: i18n.t('search.instant') });
    await user.click(instant);
    expect(instant).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('button', { name: i18n.t('search.typeMenuMany', { count: 2 }) })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
  });
});
