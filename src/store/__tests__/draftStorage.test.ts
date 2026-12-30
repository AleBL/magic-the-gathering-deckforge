import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushDraft, readDraft, writeDraft } from '../draftStorage';
import { STORAGE_KEYS } from '../../constants/storage';
import type { Card } from '../../types/Card';

const bolt = { id: 'bolt', name: 'Lightning Bolt' } as Card;

describe('draftStorage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('reads an empty draft when nothing was stored', () => {
    expect(readDraft()).toEqual({ cards: [], relatedTokens: [] });
  });

  it('round-trips the cards once the batched write lands', () => {
    writeDraft({ cards: [bolt], relatedTokens: [] });
    expect(localStorage.getItem(STORAGE_KEYS.draftDeck)).toBeNull();

    vi.runAllTimers();
    expect(readDraft().cards.map((card) => card.name)).toEqual(['Lightning Bolt']);
  });

  it('keeps only the last of several quick writes', () => {
    writeDraft({ cards: [bolt], relatedTokens: [] });
    writeDraft({ cards: [bolt, bolt], relatedTokens: [] });
    vi.runAllTimers();
    expect(readDraft().cards).toHaveLength(2);
  });

  it('removes the stored draft when it is emptied', () => {
    flushDraft({ cards: [bolt], relatedTokens: [] });
    flushDraft({ cards: [], relatedTokens: [] });
    expect(localStorage.getItem(STORAGE_KEYS.draftDeck)).toBeNull();
  });

  it('ignores a stored value it cannot read instead of failing to boot', () => {
    localStorage.setItem(STORAGE_KEYS.draftDeck, '{not json');
    expect(readDraft()).toEqual({ cards: [], relatedTokens: [] });

    localStorage.setItem(STORAGE_KEYS.draftDeck, JSON.stringify({ cards: 'nope' }));
    expect(readDraft()).toEqual({ cards: [], relatedTokens: [] });
  });
});

describe('the deck store draft', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // Autosave: a deck exists from its first card, and the session remembers which deck is open
  // so a reload reopens it instead of starting a second untitled deck.
  it('stores the open deck with its working copy and forgets it when editing ends', async () => {
    const { useDeckStore } = await import('../useDeckStore');
    useDeckStore.getState().cancelEdit();
    useDeckStore.getState().addCard(bolt);
    vi.runAllTimers();
    const started = readDraft();
    expect(started.cards).toHaveLength(1);
    expect(started.deck?.id).toBe(useDeckStore.getState().editingDeck.deckId);
    expect(started.deck?.id).toBeTruthy();

    useDeckStore.getState().loadDeckToEdit({
      id: 'deck-1',
      name: 'Burn',
      format: 'modern',
      cards: [bolt, { ...bolt, id: 'bolt-2' } as Card]
    });
    vi.runAllTimers();
    expect(readDraft()).toMatchObject({ deck: { id: 'deck-1', name: 'Burn', format: 'modern' } });
    expect(readDraft().cards).toHaveLength(2);

    useDeckStore.getState().cancelEdit();
    vi.runAllTimers();
    expect(readDraft()).toEqual({ cards: [], relatedTokens: [] });
  });

  it('reads a draft stored before autosave, which has no deck, as cards only', () => {
    localStorage.setItem(STORAGE_KEYS.draftDeck, JSON.stringify({ cards: [bolt], relatedTokens: [] }));

    expect(readDraft()).toEqual({ cards: [bolt], relatedTokens: [] });
  });
});
