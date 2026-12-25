import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../../plugins/i18n';
import { DeckFormatType } from '../../../types/enums';
import { DeckReady } from '../DeckReady';

const seal = (isValid: boolean, { isBuilding = true, format = DeckFormatType.MODERN as DeckFormatType } = {}) => (
  <DeckReady isBuilding={isBuilding} isValid={isValid} format={format} />
);

describe('DeckReady', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it('is stamped once, when the deck becomes legal, and leaves by itself', () => {
    const { rerender } = render(seal(false));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    rerender(seal(true));
    expect(screen.getByRole('status')).toHaveTextContent('Deck ready');

    act(() => vi.advanceTimersByTime(3000));
    rerender(seal(true));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('goes away if the deck stops being legal while it shows', () => {
    const { rerender } = render(seal(false));
    rerender(seal(true));
    rerender(seal(false));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('says nothing for a deck that opens legal, one being read or one with no format', () => {
    render(seal(true));
    const read = render(seal(false, { isBuilding: false }));
    read.rerender(seal(true, { isBuilding: false }));
    const free = render(seal(false, { format: DeckFormatType.FREEFORM }));
    free.rerender(seal(true, { format: DeckFormatType.FREEFORM }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
