import Dexie, { type Table } from 'dexie';
import { Deck, DeckVersion, MatchRecord } from '../types/Deck';
import { CollectionEntry } from '../types/Collection';
import { withPrintingIds } from '../utils/deckEntry';

class MagicDatabase extends Dexie {
  decks!: Table<Deck, string>;
  collection!: Table<CollectionEntry, string>;
  deckVersions!: Table<DeckVersion, string>;
  matches!: Table<MatchRecord, string>;

  constructor() {
    super('MagicDecksDB');
    this.version(1).stores({
      decks: 'id, name, format, createdAt'
    });
    // v2 introduces the personal collection. Existing decks carry over
    // untouched — Dexie keeps unlisted stores intact across upgrades.
    this.version(2).stores({
      decks: 'id, name, format, createdAt',
      collection: 'id, oracleId, name, set, rarity, updatedAt'
    });
    // v3 adds per-deck version snapshots (deck history).
    this.version(3).stores({
      decks: 'id, name, format, createdAt',
      collection: 'id, oracleId, name, set, rarity, updatedAt',
      deckVersions: 'id, deckId, createdAt'
    });
    // v4 adds the match log. Earlier stores are restated unchanged.
    this.version(4).stores({
      decks: 'id, name, format, createdAt',
      collection: 'id, oracleId, name, set, rarity, updatedAt',
      deckVersions: 'id, deckId, createdAt',
      matches: 'id, deckId, playedAt'
    });
    // v5 changes no store. It repairs card ids written by imports before `instanceId`
    // existed (the printing id plus a uuid), which showed an imported playset as four rows
    // of one and broke every lookup by printing. Versions are repaired too, or restoring one
    // would bring the old ids back.
    this.version(5)
      .stores({
        decks: 'id, name, format, createdAt',
        collection: 'id, oracleId, name, set, rarity, updatedAt',
        deckVersions: 'id, deckId, createdAt',
        matches: 'id, deckId, playedAt'
      })
      .upgrade(async (tx) => {
        await tx
          .table<Deck, string>('decks')
          .toCollection()
          .modify((deck) => {
            deck.cards = withPrintingIds(deck.cards ?? []);
          });
        await tx
          .table<DeckVersion, string>('deckVersions')
          .toCollection()
          .modify((version) => {
            version.cards = withPrintingIds(version.cards ?? []);
          });
      });
  }
}

export const db = new MagicDatabase();
