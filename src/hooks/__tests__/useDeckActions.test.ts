import { describe, expect, it, vi, afterEach, beforeEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import i18n from '../../plugins/i18n';
import { useDeckActions } from '../useDeckActions';
import { useDeckStore } from '../../store/useDeckStore';
import { makeCard } from '../../test/factories';
import * as Scry from 'scryfall-sdk';

// The add path fans out to Scryfall to look for related tokens; that is not what these
// tests are about, so the SDK is stubbed to find nothing.
vi.mock('scryfall-sdk', () => ({
  Cards: { byName: vi.fn().mockRejectedValue(new Error('no network in tests')), byId: vi.fn() }
}));

const setup = () => {
  const showToast = vi.fn();
  const { result } = renderHook(() => useDeckActions(showToast));
  return { showToast, result };
};

describe('useDeckActions', () => {
  const originalLanguage = i18n.language;

  beforeEach(() => {
    useDeckStore.setState({ currentDeck: [], currentDeckRelatedTokens: [] });
  });

  // The language is process-wide: leaving it switched would silently retranslate every
  // suite that runs after this file.
  afterEach(async () => {
    await i18n.changeLanguage(originalLanguage);
  });

  it('adds a card to the deck and confirms it by name', async () => {
    const card = makeCard({ name: 'Lightning Bolt', printed_name: 'Lightning Bolt' });
    const { showToast, result } = setup();

    await act(async () => result.current.handleAddToDeck(card));

    expect(useDeckStore.getState().currentDeck.map((c) => c.name)).toEqual(['Lightning Bolt']);
    // Keyed, so a run of adds updates one toast instead of stacking a copy per click.
    expect(showToast).toHaveBeenCalledWith(
      expect.stringContaining('Lightning Bolt'),
      'success',
      expect.objectContaining({ label: i18n.t('common.undo') }),
      { key: 'deck-add' }
    );
  });

  // The toast names the card as the list does, and its Undo takes back the copy it names.
  it('names the card in the reader language and undoes the add', async () => {
    const card = makeCard({ name: 'Counterspell', printed_name: 'Contramágica' });
    const { showToast, result } = setup();

    await act(async () => result.current.handleAddToDeck(card));
    const [message, , action] = showToast.mock.calls[0];
    expect(message).toContain('Contramágica');
    expect(message).not.toContain('Counterspell');

    act(() => (action as { onClick: () => void }).onClick());
    expect(useDeckStore.getState().currentDeck).toHaveLength(0);
  });

  it('removes a card and offers an undo action', async () => {
    const card = makeCard({ name: 'Counterspell', printed_name: 'Counterspell' });
    const { showToast, result } = setup();
    await act(async () => result.current.handleAddToDeck(card));
    showToast.mockClear();

    act(() => result.current.handleRemoveFromDeckWithToast(card));

    expect(useDeckStore.getState().currentDeck).toHaveLength(0);
    const [, , action] = showToast.mock.calls[0];
    expect(action).toMatchObject({ label: expect.any(String), onClick: expect.any(Function) });
  });

  // The removal toast used to interpolate a hardcoded Portuguese "Removido", so an
  // English or Spanish user got one word of Portuguese in an otherwise translated app.
  // Asserted by switching the language: any message hardcoded in one language is wrong in
  // the other, which "does not contain the old word" could never tell.
  it('translates the removal message instead of hardcoding one language', async () => {
    await act(async () => {
      await i18n.changeLanguage('en');
    });
    const card = makeCard({ name: 'Counterspell', printed_name: 'Counterspell' });
    const { showToast, result } = setup();
    await act(async () => result.current.handleAddToDeck(card));
    showToast.mockClear();

    act(() => result.current.handleRemoveFromDeckWithToast(card));

    const message = showToast.mock.calls[0][0];
    expect(message).toBe(`Counterspell: ${i18n.t('cardDetails.cardRemoved')}`);
    expect(message, 'the message did not follow the language').not.toBe(
      `Counterspell: ${i18n.getFixedT('pt')('cardDetails.cardRemoved')}`
    );
  });

  it('puts the card back when undo is invoked', async () => {
    const card = makeCard({ name: 'Brainstorm', printed_name: 'Brainstorm' });
    const { showToast, result } = setup();
    await act(async () => result.current.handleAddToDeck(card));
    act(() => result.current.handleRemoveFromDeckWithToast(card));

    const undo = showToast.mock.calls.at(-1)![2] as { onClick: () => void };
    await act(async () => undo.onClick());

    expect(useDeckStore.getState().currentDeck.map((c) => c.name)).toEqual(['Brainstorm']);
  });

  // A failed token lookup used to replace "added" with a red error, which read as a failed add.
  it('keeps the card and says so when its token lookup fails', async () => {
    const card = makeCard({
      name: 'Raise the Alarm',
      printed_name: 'Raise the Alarm',
      oracle_text: 'Create two 1/1 white Soldier creature tokens.'
    });
    const { showToast, result } = setup();

    await act(async () => result.current.handleAddToDeck(card));

    expect(useDeckStore.getState().currentDeck.map((c) => c.name)).toEqual(['Raise the Alarm']);
    const variants = showToast.mock.calls.map((call) => call[1]);
    expect(variants).not.toContain('error');
    expect(showToast).toHaveBeenLastCalledWith(
      `Raise the Alarm: ${i18n.t('cardDetails.cardAddedTokensLater')}`,
      'info'
    );
  });

  // The reported bug: all_parts also lists the real cards a card combos with, and those landed
  // in the tokens zone next to the token it actually makes.
  it('adds only the tokens among the related parts, not the cards it combos with', async () => {
    vi.mocked(Scry.Cards.byId).mockResolvedValueOnce(
      makeCard({ id: 'elf-token', name: 'Elf Warrior', layout: 'token', oracle_id: undefined }) as never
    );
    const card = makeCard({
      name: 'Elvish Promenade',
      all_parts: [
        {
          id: 'elf-token',
          object: 'related_card',
          component: 'token',
          name: 'Elf Warrior',
          type_line: 'Token Creature — Elf Warrior',
          uri: ''
        },
        {
          id: 'alchemist',
          object: 'related_card',
          component: 'combo_piece',
          name: 'Gilt-Leaf Alchemist',
          type_line: 'Creature — Elf Shaman',
          uri: ''
        }
      ]
    });
    const { result } = setup();

    await act(async () => result.current.handleAddToDeck(card));

    expect(Scry.Cards.byId).toHaveBeenCalledTimes(1);
    expect(useDeckStore.getState().currentDeckRelatedTokens.map((token) => token.tokenCard.name)).toEqual([
      'Elf Warrior'
    ]);
  });

  // The row's delete button removes a 4-of with four calls. Undo used to bring back one copy.
  it('puts every copy back when undoing a whole-row removal', async () => {
    const card = makeCard({ name: 'Ponder', printed_name: 'Ponder' });
    const { showToast, result } = setup();
    for (let copy = 0; copy < 4; copy++) {
      await act(async () => result.current.handleAddToDeck(card));
    }
    showToast.mockClear();

    act(() => {
      for (let copy = 0; copy < 4; copy++) result.current.handleRemoveFromDeckWithToast(card);
    });

    expect(useDeckStore.getState().currentDeck).toHaveLength(0);
    expect(showToast.mock.calls.at(-1)![0]).toBe(`Ponder: ${i18n.t('cardDetails.copiesRemoved', { count: 4 })}`);
    const undo = showToast.mock.calls.at(-1)![2] as { onClick: () => void };
    await act(async () => undo.onClick());

    expect(useDeckStore.getState().currentDeck.map((c) => c.name)).toEqual(['Ponder', 'Ponder', 'Ponder', 'Ponder']);
  });

  it('says nothing when removing a card the deck does not hold', () => {
    const { showToast, result } = setup();

    act(() => result.current.handleRemoveFromDeckWithToast(makeCard({ name: 'Absent', printed_name: 'Absent' })));

    expect(showToast).not.toHaveBeenCalled();
  });

  it('adds a manual token with an id of its own', () => {
    const token = makeCard({ id: 'tok-1', name: 'Treasure' });
    const { result } = setup();

    act(() => result.current.handleAddTokenToDeck(token));

    const tokens = useDeckStore.getState().currentDeckRelatedTokens;
    expect(tokens).toHaveLength(1);
    // Re-adding the same token must not collide with the copy already there.
    expect(tokens[0].tokenCard.id).not.toBe('tok-1');
  });

  it('keeps repeated copies of the same token', () => {
    const token = makeCard({ id: 'tok-1', name: 'Treasure' });
    const { result } = setup();

    act(() => result.current.handleAddTokenToDeck(token));
    act(() => result.current.handleAddTokenToDeck(token));

    expect(useDeckStore.getState().currentDeckRelatedTokens).toHaveLength(2);
  });
});
