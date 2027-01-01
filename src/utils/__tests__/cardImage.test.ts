import { describe, expect, it } from 'vitest';
import { getCardImageUrl, getCardItemImageUrl } from '../cardImage';
import { makeCard } from '../../test/factories';
import type { Card } from '../../types/Card';

const localized = (overrides: Partial<Card> = {}): Card =>
  ({
    id: 'pt-bolt',
    name: 'Relâmpago',
    lang: 'pt',
    set: 'm11',
    collector_number: '149',
    image_status: 'placeholder',
    image_uris: { normal: 'https://cards.scryfall.io/normal/pt-placeholder.jpg' },
    ...overrides
  }) as Card;

describe('getCardItemImageUrl', () => {
  it('uses the English scan when the localized printing only has a stand-in image', () => {
    expect(getCardItemImageUrl(localized(), 'medium')).toBe(
      'https://api.scryfall.com/cards/m11/149/en?format=image&version=normal'
    );
  });

  it('keeps the localized scan when Scryfall has one', () => {
    expect(getCardItemImageUrl(localized({ image_status: 'highres_scan' }), 'medium')).toBe(
      'https://cards.scryfall.io/normal/pt-placeholder.jpg'
    );
  });

  it('never rewrites an English printing', () => {
    expect(getCardItemImageUrl(localized({ lang: 'en' }), 'large')).not.toContain('format=image');
  });

  it('lets a chosen printing win over the fallback', () => {
    expect(getCardItemImageUrl(localized({ selectedPrintImageUri: 'https://example.test/chosen.jpg' }), 'small')).toBe(
      'https://example.test/chosen.jpg'
    );
  });
});

describe('getCardImageUrl', () => {
  it('prefers an explicitly selected print image', () => {
    const card = makeCard({
      selectedPrintImageUri: 'https://example.test/selected.png',
      image_uris: { small: '', normal: 'https://example.test/normal.png', large: '', png: '' }
    });
    expect(getCardImageUrl(card)).toBe('https://example.test/selected.png');
  });

  it('falls back to the normal image when no gatherer image exists', () => {
    const card = makeCard({
      image_uris: { small: '', normal: 'https://example.test/normal.png', large: '', png: '' }
    });
    expect(getCardImageUrl(card)).toBe('https://example.test/normal.png');
  });

  it("uses the English scan when a localized printing only has Scryfall's stand-in image", () => {
    const card = makeCard({
      lang: 'pt',
      set: 'm10',
      collector_number: '125',
      image_status: 'placeholder',
      image_uris: { small: '', normal: 'https://example.test/stand-in.png', large: '', png: '' }
    });
    expect(getCardImageUrl(card)).toBe('https://api.scryfall.com/cards/m10/125/en?format=image&version=normal');
  });

  it.each([
    ['4bb', '4ed'],
    ['fbb', '3ed'],
    ['bchr', 'chr']
  ])('uses the English set of %s, a reprint with no English printing', (set, englishSet) => {
    const card = makeCard({ lang: 'pt', set, collector_number: '219', image_status: 'placeholder' });
    expect(getCardImageUrl(card)).toBe(
      `https://api.scryfall.com/cards/${englishSet}/219/en?format=image&version=normal`
    );
  });

  it('keeps a localized scan Scryfall does have', () => {
    const card = makeCard({
      lang: 'pt',
      set: 'm10',
      collector_number: '125',
      image_status: 'highres_scan',
      image_uris: { small: '', normal: 'https://example.test/pt.png', large: '', png: '' }
    });
    expect(getCardImageUrl(card)).toBe('https://example.test/pt.png');
  });

  it('builds a Scryfall named endpoint for basic lands with no image', () => {
    const card = makeCard({ name: 'Forest', image_uris: undefined, card_faces: undefined });
    expect(getCardImageUrl(card)).toBe('https://api.scryfall.com/cards/named?exact=forest&format=image');
  });

  it('returns an empty string when no image and not a basic land', () => {
    const card = makeCard({ name: 'Nonbasic Thing', image_uris: undefined, card_faces: undefined });
    expect(getCardImageUrl(card)).toBe('');
  });
});
