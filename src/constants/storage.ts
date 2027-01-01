// These strings are persisted in users' browsers, so renaming one discards the preference
// unless the old name is added to {@link LEGACY_STORAGE_KEYS} to fall back to.
export const STORAGE_KEYS = {
  darkMode: 'deckforge_dark_mode',
  visualEffects: 'deckforge_visual_effects',
  language: 'deckforge_language',
  cardSize: 'deckforge_card_size',
  budgetTarget: 'deckforge_budget_target',
  collectionCurrency: 'deckforge_collection_currency',
  showDeckCollectionGap: 'deckforge_show_deck_collection_gap',
  collectionToolsOpen: 'deckforge_collection_tools_open',
  /** The deck being built before it is saved. See src/store/draftStorage.ts. */
  draftDeck: 'deckforge_draft_deck',
  recentSearches: 'deckforge_recent_searches',
  tableGame: 'deckforge_table_game',
  textSize: 'deckforge_text_size',
  deskColor: 'deckforge_desk_color',
  /** About this device, so a backup file never carries the rest. */
  cardsRefreshed: 'deckforge_cards_refreshed',
  lastBackup: 'deckforge_last_backup',
  backupSnooze: 'deckforge_backup_snooze',
  /** The last newer version the desktop app told about. */
  updateAnnounced: 'deckforge_update_announced',
  persistAsked: 'deckforge_storage_persist_asked'
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

const LEGACY_STORAGE_KEYS: Partial<Record<StorageKey, string>> = {
  [STORAGE_KEYS.darkMode]: 'darkMode',
  [STORAGE_KEYS.visualEffects]: 'visualEffects'
};

// A browser may block storage or run out of room, and `window.localStorage` itself may throw. An
// app that forgets a choice is worth more than one that does not open, so neither of these throws.

/** Null forgets the key. False when the browser did not keep the change. */
export function writeStored(key: StorageKey, value: string | null): boolean {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/** Null when never set, so a caller can tell "never chosen" from "chosen and off". */
export function readStored(key: StorageKey): string | null {
  try {
    const current = window.localStorage.getItem(key);
    const legacyKey = LEGACY_STORAGE_KEYS[key];
    if (current !== null || !legacyKey) return current;

    const legacyValue = window.localStorage.getItem(legacyKey);
    // Move it over once, so the fallback stops being needed for this browser.
    if (legacyValue !== null && writeStored(key, legacyValue)) window.localStorage.removeItem(legacyKey);
    return legacyValue;
  } catch {
    return null;
  }
}
