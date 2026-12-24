import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import '../../../plugins/i18n';
import i18n from '../../../plugins/i18n';
import { CardDetailPrintsSidebar } from '../CardDetailPrintsSidebar';
import { makeCard } from '../../../test/factories';

const print = (id: string, set: string, lang: string) =>
  makeCard({ id, set, set_name: set.toUpperCase(), collector_number: '1', lang });

const m10 = print('m10-en', 'm10', 'en');
const prints = [m10, print('m10-pt', 'm10', 'pt'), print('lea-en', 'lea', 'en')];

const renderSidebar = (currentCard = m10) => {
  const onSelectPrint = vi.fn();
  render(
    <CardDetailPrintsSidebar
      isLoading={false}
      prints={prints}
      currentCard={currentCard}
      onHoverImageUrl={() => {}}
      onSelectPrint={onSelectPrint}
      getCardFaceImageUrl={() => ''}
    />
  );
  return onSelectPrint;
};
const language = () => screen.getByRole<HTMLSelectElement>('combobox', { name: 'Language' });

describe('CardDetailPrintsSidebar', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('lists only the editions printed in the chosen language', () => {
    renderSidebar();
    expect(screen.getByText('LEA')).toBeTruthy();

    fireEvent.change(language(), { target: { value: 'pt' } });
    expect(screen.queryByText('LEA')).toBeNull();
  });

  it('takes the open edition to the chosen language', () => {
    const onSelectPrint = renderSidebar();
    fireEvent.change(language(), { target: { value: 'pt' } });
    expect(onSelectPrint).toHaveBeenCalledWith(expect.objectContaining({ id: 'm10-pt' }));
  });

  it('falls back to English when no edition is in the language of the card', () => {
    renderSidebar(print('khm-ja', 'khm', 'ja'));
    expect(language().value).toBe('en');
    expect(screen.getByText('LEA')).toBeTruthy();
  });
});
