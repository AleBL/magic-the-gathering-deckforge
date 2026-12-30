import { describe, expect, it } from 'vitest';
import i18n from '../../plugins/i18n';
import { DECK_FORMATS, DeckFormatType } from '../../types/enums';
import { formatLabelKey } from '../../utils/formatLabel';
import { DECK_FORMAT_OPTIONS } from '../deckFormats';

describe('deck formats', () => {
  it('offers every format in the picker, and all but freeform in the legality lists', () => {
    const offered = DECK_FORMAT_OPTIONS.map(({ value }) => value);
    expect([...offered].sort()).toEqual(Object.values(DeckFormatType).sort());
    expect(offered).toEqual([DeckFormatType.FREEFORM, ...DECK_FORMATS]);
  });

  // The keys are built from the format, so the translation check cannot see a missing one.
  it.each(DECK_FORMAT_OPTIONS)('names $value and its rule in every language', ({ value, labelKey }) => {
    expect(labelKey).toBe(formatLabelKey(value));
    for (const lng of ['en', 'pt', 'es']) {
      expect(i18n.exists(labelKey, { lng, fallbackLng: [] }), `${labelKey} in ${lng}`).toBe(true);
      expect(i18n.exists(`validation.formatRules.${value}`, { lng, fallbackLng: [] }), `rule in ${lng}`).toBe(true);
    }
  });
});
