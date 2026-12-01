import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from '../../../plugins/i18n';
import { WorkingDeckHeader } from '../DeckPreviewHeaders';
import { useDeckStore } from '../../../store/useDeckStore';

describe('WorkingDeckHeader', () => {
  beforeEach(() => {
    useDeckStore.setState({
      editingDeck: { deckId: 'd1', deckName: 'Unnamed deck', deckFormat: 'freeform', deckNotes: '' }
    });
  });

  // Renaming used to mean leaving the editor for the library's dialog.
  it('renames the open deck in place', async () => {
    const user = userEvent.setup();
    render(<WorkingDeckHeader isEditing cardCount={3} deckName="Unnamed deck" />);

    await user.click(screen.getByRole('button', { name: i18n.t('deck.renameDeck') }));
    const field = screen.getByRole('textbox', { name: i18n.t('deck.deckNamePlaceholder') });
    await user.clear(field);
    await user.type(field, 'Mono-red burn{Enter}');

    expect(useDeckStore.getState().editingDeck.deckName).toBe('Mono-red burn');
  });

  it('keeps the name when the rename is cancelled or left empty', async () => {
    const user = userEvent.setup();
    render(<WorkingDeckHeader isEditing cardCount={3} deckName="Unnamed deck" />);

    await user.click(screen.getByRole('button', { name: i18n.t('deck.renameDeck') }));
    await user.type(screen.getByRole('textbox'), 'Something{Escape}');
    await user.click(screen.getByRole('button', { name: i18n.t('deck.renameDeck') }));
    await user.clear(screen.getByRole('textbox'));
    await user.keyboard('{Enter}');

    expect(useDeckStore.getState().editingDeck.deckName).toBe('Unnamed deck');
  });
});
