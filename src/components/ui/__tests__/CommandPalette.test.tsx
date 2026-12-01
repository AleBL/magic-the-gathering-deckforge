import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from '../../../plugins/i18n';
import CommandPalette from '../CommandPalette';
import { useDeckStore } from '../../../store/useDeckStore';

vi.mock('dexie-react-hooks', () => ({
  useLiveQuery: () => [
    { id: 'd1', name: 'Burn' },
    { id: 'd2', name: 'Elves' }
  ]
}));

const renderPalette = (setActiveTab = vi.fn()) => {
  render(
    <CommandPalette
      isOpen
      onClose={vi.fn()}
      setActiveTab={setActiveTab}
      isDarkMode={false}
      setIsDarkMode={vi.fn()}
      onShowShortcuts={vi.fn()}
    />
  );
  return setActiveTab;
};

describe('CommandPalette', () => {
  beforeEach(() => useDeckStore.setState({ pendingOpenDeckId: null, pendingSearchQuery: null }));

  it('finds a saved deck by name and opens it on the deck tab', async () => {
    const user = userEvent.setup();
    const setActiveTab = renderPalette();

    await user.type(screen.getByRole('textbox'), 'bur');
    await user.click(screen.getByRole('button', { name: i18n.t('commandPalette.openDeck', { name: 'Burn' }) }));

    expect(setActiveTab).toHaveBeenCalledWith('deck');
    expect(useDeckStore.getState().pendingOpenDeckId).toBe('d1');
    expect(screen.queryByText(i18n.t('commandPalette.openDeck', { name: 'Elves' }))).toBeNull();
  });

  it('hands whatever was typed to card search', async () => {
    const user = userEvent.setup();
    const setActiveTab = renderPalette();

    await user.type(screen.getByRole('textbox'), 'lightning bolt{Enter}');

    expect(setActiveTab).toHaveBeenCalledWith('search');
    expect(useDeckStore.getState().pendingSearchQuery).toBe('lightning bolt');
  });
});
