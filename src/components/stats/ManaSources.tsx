import { CSSProperties, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCheck } from 'react-icons/lu';
import { WarningIcon } from '../icons';
import { DeckStatistics } from '../../utils/deckStatistics';
import { diagnoseColorSources } from '../../utils/deckDoctor';
import { formatNumber } from '../../utils/numberFormat';
import { getSymbolUrl } from '../../utils/symbolHelper';
import { ColorLabel } from './colorLabels';

interface ManaSourcesProps {
  stats: DeckStatistics;
  colorLabels: Record<string, ColorLabel>;
}

const percent = (value: number) => `${formatNumber(value * 100, 0)}%`;

/**
 * Lands for each color against how many the deck asks for. The chart it replaces drew symbols and
 * sources on one scale (46 beside 13), so every deck looked short of every color.
 */
export function ManaSources({ stats, colorLabels }: ManaSourcesProps) {
  const { t } = useTranslation();
  const rows = useMemo(() => diagnoseColorSources(stats), [stats]);
  const scale = Math.max(1, ...rows.map((row) => Math.max(row.sources, row.idealSources))) * 1.08;
  if (rows.length === 0) return null;

  return (
    <section className="min-w-0 space-y-4" aria-labelledby="mana-sources-title">
      <h3 id="mana-sources-title" className="rule-heading font-display">
        {t('stats.sourcesTitle')}
      </h3>
      <ul className="mana-sources">
        {rows.map((row) => (
          <li key={row.color} className="mana-source" data-color={row.color} data-short={row.deficit > 0 || undefined}>
            <img src={getSymbolUrl(`{${row.color}}`)} alt="" className="mana-source-symbol" />
            <div className="mana-source-body">
              <p className="mana-source-line">
                <span className="mana-source-name">{colorLabels[row.color]?.name}</span>
                <span className="mana-source-count">
                  {t('stats.sourcesCount', { sources: row.sources, ideal: row.idealSources })}
                </span>
                <span className="mana-source-verdict">
                  {row.deficit > 0 ? <WarningIcon aria-hidden="true" /> : <LuCheck aria-hidden="true" />}
                  {row.deficit > 0 ? t('stats.sourcesMissing', { count: row.deficit }) : t('stats.sourcesEnough')}
                </span>
              </p>
              <div
                className="mana-source-track"
                aria-hidden="true"
                style={{ '--have': row.sources / scale, '--need': row.idealSources / scale } as CSSProperties}
              />
              <p className="mana-source-note">{t('stats.sourcesHand', { percent: percent(row.openingHandProb) })}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="text-sm text-fg-muted">{t('stats.sourcesHint')}</p>
    </section>
  );
}
