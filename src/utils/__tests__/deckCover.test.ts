import { describe, it, expect } from 'vitest';
import {
  artView,
  cardArtCrop,
  coverStyle,
  deckCloth,
  headerCards,
  largeCardArt,
  pickHeroCard,
  resolveDeckCoverCard,
  resolveDeckCoverArt
} from '../deckCover';
import { Card } from '../../types/Card';

const c = (id: string, extra: Partial<Card> = {}): Card => ({ id, name: id, ...extra }) as Card;
const withArt = (id: string, art: string, extra: Partial<Card> = {}): Card =>
  c(id, { image_uris: { small: '', normal: '', large: '', png: '', art_crop: art }, ...extra });

describe('cardArtCrop', () => {
  it('reads the front face art when the card itself has none', () => {
    const card = c('x', {
      card_faces: [
        { name: 'f', type_line: '', image_uris: { small: '', normal: '', large: '', png: '', art_crop: 'face' } }
      ]
    });
    expect(cardArtCrop(card)).toBe('face');
  });

  it('returns undefined for a card with no art', () => {
    expect(cardArtCrop(c('x'))).toBeUndefined();
  });
});

describe('largeCardArt', () => {
  const localized = (extra: Partial<Card> = {}) =>
    withArt('Raio', 'own', { lang: 'pt', set: 'dmr', collector_number: '45', image_status: 'lowres', ...extra });

  it('asks for the English scan of a localized printing', () => {
    expect(largeCardArt(localized())).toBe('https://api.scryfall.com/cards/dmr/45/en?format=image&version=art_crop');
  });

  it("keeps the card's own art when it is in English or already sharp", () => {
    expect(largeCardArt(localized({ lang: 'en' }))).toBe('own');
    expect(largeCardArt(localized({ image_status: 'highres_scan' }))).toBe('own');
    expect(largeCardArt(c('x', { lang: 'pt', set: 'dmr', collector_number: '45' }))).toBeUndefined();
  });
});

describe('pickHeroCard', () => {
  it('prefers the commander', () => {
    const commander = c('Codie', { isCommander: true });
    expect(pickHeroCard([c('Bolt'), commander])).toBe(commander);
  });

  it('falls back to a card with key art', () => {
    const bolt = withArt('Bolt', 'x');
    expect(pickHeroCard([c('Plains'), bolt])).toBe(bolt);
  });
});

describe('resolveDeckCoverCard', () => {
  it('honours a valid user-chosen cover', () => {
    const chosen = withArt('chosen', 'a');
    const card = resolveDeckCoverCard({
      cards: [withArt('hero', 'b', { isCommander: true }), chosen],
      coverCardId: 'chosen'
    });
    expect(card).toBe(chosen);
  });

  it('falls back to the hero card when the chosen cover is gone', () => {
    const commander = withArt('cmd', 'b', { isCommander: true });
    const card = resolveDeckCoverCard({ cards: [commander], coverCardId: 'deleted' });
    expect(card).toBe(commander);
  });
});

describe('resolveDeckCoverArt', () => {
  it('returns the resolved cover art url', () => {
    expect(resolveDeckCoverArt({ cards: [withArt('a', 'art-url')] })).toBe('art-url');
  });

  it('returns undefined when nothing carries art', () => {
    expect(resolveDeckCoverArt({ cards: [c('a')] })).toBeUndefined();
  });
});

describe('headerCards', () => {
  const bolt = withArt('bolt', 'b');
  const lead = (id: string) => withArt(id, id, { isCommander: true });

  it('shows the commander, or both, whatever the cover', () => {
    const [tymna, kraum] = [lead('tymna'), lead('kraum')];
    expect(headerCards({ cards: [bolt, tymna], coverCardId: 'bolt' })).toEqual([tymna]);
    expect(headerCards({ cards: [bolt, tymna, kraum] })).toEqual([tymna, kraum]);
    expect(headerCards({ cards: [tymna, kraum, lead('extra')] })).toEqual([tymna, kraum]);
  });

  it('shows the cover alone without a commander, and nothing without art', () => {
    expect(headerCards({ cards: [withArt('guide', 'g'), bolt], coverCardId: 'bolt' })).toEqual([bolt]);
    expect(headerCards({ cards: [] })).toEqual([]);
  });
});

describe('deckCloth', () => {
  it('binds a deck in its color, in gold for several and in grey for none', () => {
    expect(deckCloth([c('a', { color_identity: ['R'] }), c('b', { color_identity: ['R'] })])).toBe('R');
    expect(deckCloth([c('a', { color_identity: ['R'] }), c('b', { color_identity: ['W'] })])).toBe('M');
    expect(deckCloth([c('a', { color_identity: [] })])).toBe('C');
    expect(deckCloth([c('a', { colors: ['G'] })])).toBe('G');
  });
});

describe('coverStyle', () => {
  it('shows one half of a split card and keeps the chosen height', () => {
    const split = withArt('fire', 'fire.jpg', { layout: 'split' });
    expect(artView(split)).toHaveProperty('objectViewBox');
    expect(artView(withArt('bear', 'bear.jpg'))).toEqual({});
    const framed = coverStyle({ cards: [split], coverCardId: 'fire', coverFocus: 80 });
    expect(framed).toHaveProperty('objectViewBox');
    expect(framed.objectPosition).toContain('80%');
  });
});
