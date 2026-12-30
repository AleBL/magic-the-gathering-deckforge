import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from '../../../plugins/i18n';
import { SavedDeckHeader, WorkingDeckHeader } from '../DeckPreviewHeaders';
import { useDeckStore } from '../../../store/useDeckStore';
import { makeCard } from '../../../test/factories';

const art = (art_crop: string) => ({ image_uris: { small: '', normal: '', large: '', png: '', art_crop } });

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

  // Name and format are edited where the cards are: the saved-deck view no longer has its own
  // dialog for them, so the editor has to offer the format too.
  it('changes the open deck’s format in place', async () => {
    const user = userEvent.setup();
    render(<WorkingDeckHeader isEditing cardCount={3} deckName="Unnamed deck" />);

    await user.selectOptions(
      screen.getByRole('combobox', { name: new RegExp(i18n.t('validation.format')) }),
      i18n.t('validation.modern')
    );

    expect(useDeckStore.getState().editingDeck.deckFormat).toBe('modern');
  });
});

describe('the cover in the editor', () => {
  it('opens the cover chooser, and is not there for a deck with no art', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <WorkingDeckHeader isEditing cardCount={1} cover={{ cards: [makeCard(art('a.jpg'))] }} />
    );

    await user.click(screen.getByRole('button', { name: i18n.t('deck.setCover') }));
    expect(useDeckStore.getState().pendingAction).toBe('cover-selected-deck');

    rerender(<WorkingDeckHeader isEditing cardCount={1} cover={{ cards: [makeCard()] }} />);
    expect(screen.queryByRole('button', { name: i18n.t('deck.setCover') })).toBeNull();
  });
});

describe('SavedDeckHeader', () => {
  it('shows the chosen cover as it was framed, and no art over the analysis', () => {
    const deck = {
      id: 'd1',
      name: 'Burn',
      format: 'modern' as const,
      cards: [makeCard({ id: 'hero', ...art('hero.jpg') }), makeCard({ id: 'chosen', ...art('chosen.jpg') })],
      coverCardId: 'chosen',
      coverFocus: 70,
      createdAt: '2026-01-01'
    };
    const { container, rerender } = render(<SavedDeckHeader deck={deck} isValid />);
    const picture = container.querySelector('.deck-header-art img');
    expect(picture).toHaveAttribute('src', 'chosen.jpg');
    expect(picture).toHaveStyle({ objectPosition: '50% 70%' });

    rerender(<SavedDeckHeader deck={deck} isValid compact />);
    expect(container.querySelector('.deck-header-art')).toBeNull();
  });

  it('offers no editing of its own, leaving that to the one Edit button', () => {
    render(
      <SavedDeckHeader
        deck={{ id: 'd1', name: 'Burn', format: 'modern', cards: [], createdAt: '2026-01-01' }}
        isValid
      />
    );

    expect(screen.getByRole('heading', { name: /Burn/ })).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
