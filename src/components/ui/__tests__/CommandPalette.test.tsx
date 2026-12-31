import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from '../../../plugins/i18n';
import CommandPalette from '../CommandPalette';
import { useDeckStore } from '../../../store/useDeckStore';

vi.mock('dexie-react-hooks', () => ({
  useLiveQuery: () => [
    { id: 'd1', name: 'Burn', count: 60 },
    { id: 'd2', name: 'Elves', count: 2 },
    { id: 'd3', name: 'Dragões', count: 60 }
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
    await user.click(screen.getByRole('button', { name: /^Burn/ }));

    expect(setActiveTab).toHaveBeenCalledWith('deck');
    expect(useDeckStore.getState().pendingOpenDeckId).toBe('d1');
    expect(screen.queryByText('Elves')).toBeNull();
  });

  it('finds decks and commands typed without their accents', async () => {
    const user = userEvent.setup();
    renderPalette();

    await user.type(screen.getByRole('textbox'), 'dragoes');
    expect(screen.getByRole('button', { name: /^Dragões/ })).toBeVisible();

    await user.clear(screen.getByRole('textbox'));
    await user.type(screen.getByRole('textbox'), 'colecao');
    expect(screen.getByRole('button', { name: i18n.t('commandPalette.goToCollection') })).toBeVisible();
  });

  // With nothing typed: the open deck's own actions first, then the latest decks to reopen, and
  // languages offered as a change, never the one in use.
  it('leads with the open deck, then the latest decks, and offers only other languages', () => {
    useDeckStore.setState({ selectedDeckSummary: { id: 'd1', name: 'Burn', cardCount: 60 } });
    try {
      renderPalette();
      const labels = screen.getAllByRole('button').map((button) => button.textContent);

      expect(labels[0]).toBe(i18n.t('commandPalette.editDeck', { name: 'Burn' }));
      expect(labels).toContain(`Elves${i18n.t('commandPalette.deckMeta', { count: 2 })}`);
      // The open deck is not offered again as a deck to open.
      expect(labels.filter((label) => label?.startsWith('Burn'))).toEqual([]);
      const current = i18n.language.slice(0, 2);
      const currentName = { en: 'English', es: 'Español', pt: 'Português' }[current] ?? current;
      expect(labels).not.toContain(i18n.t('commandPalette.switchLanguage', { language: currentName }));
    } finally {
      useDeckStore.setState({ selectedDeckSummary: null });
    }
  });

  it('hands whatever was typed to card search', async () => {
    const user = userEvent.setup();
    const setActiveTab = renderPalette();

    await user.type(screen.getByRole('textbox'), 'lightning bolt{Enter}');

    expect(setActiveTab).toHaveBeenCalledWith('search');
    expect(useDeckStore.getState().pendingSearchQuery).toBe('lightning bolt');
  });
});
