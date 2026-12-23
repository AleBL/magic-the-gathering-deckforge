import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from '../../../plugins/i18n';
import DeckCoverModal from '../DeckCoverModal';
import { makeCard } from '../../../test/factories';
import { Card } from '../../../types/Card';
import { Deck } from '../../../types/Deck';

const withArt = (id: string, name: string): Card =>
  makeCard({
    id,
    name,
    printed_name: undefined,
    image_uris: { small: '', normal: '', large: '', png: '', art_crop: `${id}.jpg` }
  });

const deckOf = (cards: Card[], extra: Partial<Deck> = {}): Deck => ({
  id: 'd1',
  name: 'Burn',
  format: 'modern',
  cards,
  createdAt: '2026-01-01',
  ...extra
});

const use = () => screen.getByRole('button', { name: i18n.t('deck.useCover') });

describe('DeckCoverModal', () => {
  it('previews a card before it becomes the cover, and saves it with its framing', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const { container } = render(
      <DeckCoverModal
        deck={deckOf([withArt('bolt', 'Lightning Bolt'), withArt('guide', 'Goblin Guide')])}
        onSelect={onSelect}
        onClose={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Goblin Guide' }));
    fireEvent.change(screen.getByRole('slider', { name: i18n.t('deck.coverFraming') }), { target: { value: '70' } });
    expect(onSelect).not.toHaveBeenCalled();
    for (const picture of container.querySelectorAll('.cover-chooser-preview img')) {
      expect(picture).toHaveAttribute('src', 'guide.jpg');
      expect(picture).toHaveStyle({ objectPosition: '50% 70%' });
    }

    await user.click(use());
    expect(onSelect).toHaveBeenCalledWith('guide', 70);
  });

  // Two printings share a name and the grid shows one a name: changing only the framing must not
  // swap the picture for the other printing.
  it('keeps the printing already on the cover when only the framing changes', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <DeckCoverModal
        deck={deckOf([withArt('bolt-old', 'Lightning Bolt'), withArt('bolt-new', 'Lightning Bolt')], {
          coverCardId: 'bolt-new',
          coverFocus: 10
        })}
        onSelect={onSelect}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByRole('button', { name: 'Lightning Bolt', pressed: true })).toBeInTheDocument();
    await user.click(use());
    expect(onSelect).toHaveBeenCalledWith('bolt-new', 10);
  });

  it('says a deck without art needs cards first', () => {
    render(<DeckCoverModal deck={deckOf([makeCard()])} onSelect={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText(i18n.t('deck.addCardsMessage'))).toBeInTheDocument();
    expect(screen.queryByRole('slider')).toBeNull();
  });
});
