import { DeckFormat } from '../types/Deck';
import { DeckFormatType } from '../types/enums';

/** The formats a deck can be built for, in the order every format picker lists them. */
export const DECK_FORMAT_OPTIONS: readonly { value: DeckFormat; labelKey: string }[] = [
  { value: DeckFormatType.FREEFORM, labelKey: 'validation.freeform' },
  { value: DeckFormatType.STANDARD, labelKey: 'validation.standard' },
  { value: DeckFormatType.PIONEER, labelKey: 'validation.pioneer' },
  { value: DeckFormatType.MODERN, labelKey: 'validation.modern' },
  { value: DeckFormatType.COMMANDER, labelKey: 'validation.commander' },
  { value: DeckFormatType.BRAWL, labelKey: 'validation.brawl' },
  { value: DeckFormatType.LEGACY, labelKey: 'validation.legacy' },
  { value: DeckFormatType.VINTAGE, labelKey: 'validation.vintage' },
  { value: DeckFormatType.PAUPER, labelKey: 'validation.pauper' }
];
