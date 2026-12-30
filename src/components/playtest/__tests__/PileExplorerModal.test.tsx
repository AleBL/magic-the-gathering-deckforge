import { expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PlaytestCard } from '../../../types/Playtest';
import { makeCard } from '../../../test/factories';
import PileExplorerModal from '../PileExplorerModal';

it('finds a card in the pile typed without its accents', async () => {
  const user = userEvent.setup();
  const cards = ['Relâmpago', 'Contramágica'].map((name) => ({
    playtestId: name,
    card: makeCard({ printed_name: name })
  })) as PlaytestCard[];
  render(<PileExplorerModal title="Library" cards={cards} onClose={vi.fn()} onMoveCard={vi.fn()} />);

  await user.type(screen.getByRole('textbox'), 'relampago');

  expect(screen.getByAltText('Relâmpago')).toBeVisible();
  expect(screen.queryByAltText('Contramágica')).toBeNull();
});
