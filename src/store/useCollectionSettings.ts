import { create } from 'zustand';
import { Currency } from '../types/Collection';
import { STORAGE_KEYS, readStored, writeStored } from '../constants/storage';

interface CollectionSettingsState {
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  /**
   * Whether a deck shows the "missing from your collection" summary. Opt-out, not opt-in: it is
   * useful by default, but permanent for nobody.
   */
  showDeckGap: boolean;
  setShowDeckGap: (show: boolean) => void;
}

/** Small shared store so the collection screen and deck summary agree on currency. */
export const useCollectionSettings = create<CollectionSettingsState>((set) => ({
  currency: readStored(STORAGE_KEYS.collectionCurrency) === 'eur' ? 'eur' : 'usd',
  setCurrency: (currency) => {
    writeStored(STORAGE_KEYS.collectionCurrency, currency);
    set({ currency });
  },
  showDeckGap: readStored(STORAGE_KEYS.showDeckCollectionGap) !== 'false',
  setShowDeckGap: (showDeckGap) => {
    writeStored(STORAGE_KEYS.showDeckCollectionGap, String(showDeckGap));
    set({ showDeckGap });
  }
}));
