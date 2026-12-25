import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import { CrownIcon, PileIcon, RibbonIcon, ShieldIcon } from '../icons';
import { formatForImport, ParseResult } from '../../services/deckImportService';
import { useDeckStore } from '../../store/useDeckStore';
import { formatLabelKey } from '../../utils/formatLabel';

type Place = 'commander' | 'main' | 'sideboard' | 'maybeboard';
const PLACES: { place: Place; icon: IconType; labelKey: string }[] = [
  { place: 'commander', icon: CrownIcon, labelKey: 'cardDetails.commanderBadge' },
  { place: 'main', icon: PileIcon, labelKey: 'deck.printFilters.main' },
  { place: 'sideboard', icon: ShieldIcon, labelKey: 'deck.printFilters.sideboard' },
  { place: 'maybeboard', icon: RibbonIcon, labelKey: 'deck.printFilters.maybeboard' }
];
const placeOf = ({ isCommander, zone }: ParseResult): Place =>
  isCommander ? 'commander' : zone === 'sideboard' || zone === 'maybeboard' ? zone : 'main';

/** Where the app will put each line of the pasted list, before anything is looked up. */
export function ImportPreview({ parsed }: { readonly parsed: ParseResult[] }) {
  const { t } = useTranslation();
  const { deckId, deckFormat } = useDeckStore((state) => state.editingDeck);
  const groups = PLACES.map((entry) => {
    const lines = parsed.filter((line) => placeOf(line) === entry.place);
    return { ...entry, lines, copies: lines.reduce((sum, { quantity }) => sum + quantity, 0) };
  }).filter(({ copies }) => copies > 0);

  return (
    <div className="import-preview">
      <ul className="import-tally">
        {groups.map(({ place, icon: Icon, labelKey, copies }) => (
          <li key={place}>
            <Icon aria-hidden="true" />
            <b className="import-count">{copies}</b> {t(labelKey)}
          </li>
        ))}
        <li className="import-tally-format">
          {t('validation.format')}: <b>{t(formatLabelKey(formatForImport(parsed, deckId, deckFormat)))}</b>
        </li>
      </ul>
      <div className="import-read">
        {groups.map(({ place, labelKey, lines }) => (
          <section key={place}>
            <h4 className="deck-group-heading">
              <span className="section-label">{t(labelKey)}</span>
            </h4>
            <ul>
              {lines.map((line, index) => (
                <li key={index}>
                  <span className="deck-card-qty">{line.quantity}</span>
                  <span>{line.name}</span>
                  {line.set ? <span className="import-read-set">{line.set.toUpperCase()}</span> : null}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
