import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from '../../../plugins/i18n';
import DeckValidationBadge from '../DeckValidationBadge';
import { validateDeck } from '../../../utils/deckValidator';
import { makeCard } from '../../../test/factories';
import { DeckFormat } from '../../../types/Deck';

const forests = (count: number) =>
  Array.from({ length: count }, () => makeCard({ name: 'Forest', type_line: 'Basic Land — Forest' }));

const show = (count: number, format: DeckFormat) =>
  render(<DeckValidationBadge validation={validateDeck(forests(count), format)} formatKey={format} />);

describe('DeckValidationBadge', () => {
  it('says how many cards are missing, for the size of the format', () => {
    show(38, 'modern');
    expect(screen.getByText(i18n.t('validation.short.missingCards', { count: 22, size: 60 }))).toBeInTheDocument();
  });

  // Commander is an exact size: too many cards is a problem of its own, not "-3 missing".
  it('says how many cards are over in a Commander deck', () => {
    show(103, 'commander');
    expect(screen.getByText(i18n.t('validation.short.extraCards', { count: 3, size: 100 }))).toBeInTheDocument();
  });

  it('names the format of the deck in the list of problems', async () => {
    show(60, 'brawl');
    await userEvent.click(screen.getByRole('button'));
    const sentence = i18n.t('validation.validationCommanderExactCards', { count: 60, format: 'Brawl' });
    expect(sentence).toContain('Brawl');
    expect(screen.getByText(sentence)).toBeInTheDocument();
  });
});
