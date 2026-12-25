import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuStar } from 'react-icons/lu';
import { Card } from '../../types/Card';
import { DeckStatistics } from '../../utils/deckStatistics';
import { planBudgetCuts } from '../../utils/budgetPlanner';
import { STORAGE_KEYS } from '../../constants/storage';
import { getCardArtCropUrl } from '../../utils/deckGrouping';
import { artView } from '../../utils/deckCover';
import { localizedCardName } from '../../utils/cardFaces';
import { formatNumber, formatPrice } from '../../utils/numberFormat';

interface BudgetEstimatorPanelProps {
  stats: DeckStatistics;
  cards: Card[];
}

/** The cuts named one by one; a deck far over its target would list most of itself. */
const CUTS_SHOWN = 6;

const BUDGET_TARGET_KEY = STORAGE_KEYS.budgetTarget;

export function BudgetEstimatorPanel({ stats, cards }: BudgetEstimatorPanelProps) {
  const { t } = useTranslation();

  const copies = useMemo(
    () =>
      cards.map((card) => ({
        id: card.id,
        name: card.printed_name || card.name,
        price: parseFloat(card.prices?.usd || '0')
      })),
    [cards]
  );

  const [budgetTarget, setBudgetTarget] = useState<string>(() => localStorage.getItem(BUDGET_TARGET_KEY) || '');
  const targetNum = parseFloat(budgetTarget) || 0;
  const plan = useMemo(
    () => planBudgetCuts(copies, stats.totalUsdPrice, targetNum),
    [copies, stats.totalUsdPrice, targetNum]
  );

  const handleTargetChange = (value: string) => {
    setBudgetTarget(value);
    if (value) localStorage.setItem(BUDGET_TARGET_KEY, value);
    else localStorage.removeItem(BUDGET_TARGET_KEY);
  };

  return (
    <div className="space-y-4">
      <h3 className="rule-heading font-display">{t('stats.budgetEstimator')}</h3>

      <div className="grid grid-cols-2 gap-4">
        <div className="stat-tile">
          <span className="stat-tile-label">{t('stats.totalUsd')}</span>
          <span className="stat-tile-value font-display text-gilt">{formatPrice(stats.totalUsdPrice, 'usd')}</span>
        </div>
        <div className="stat-tile">
          <span className="stat-tile-label">{t('stats.totalEur')}</span>
          <span className="stat-tile-value font-display text-gilt">{formatPrice(stats.totalEurPrice, 'eur')}</span>
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="budget-target" className="text-xs font-semibold text-fg-muted block">
          {t('stats.budgetTarget')}
        </label>
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-semibold text-fg-muted">$</span>
          <input
            id="budget-target"
            type="number"
            min="0"
            inputMode="decimal"
            value={budgetTarget}
            onChange={(e) => handleTargetChange(e.target.value)}
            placeholder={t('stats.budgetTargetPlaceholder')}
            className="w-24 min-h-11 sm:min-h-0 px-2 py-1 rounded-lg border border-line bg-surface-1 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-focus"
          />
        </div>
        {targetNum > 0 &&
          (plan.overBy > 0 ? (
            <div className="space-y-1.5 p-2.5 rounded-lg bg-danger-soft border border-danger/40">
              <span className="text-xs font-semibold text-danger block">
                {t('stats.overBudgetBy', { amount: formatPrice(plan.overBy, 'usd') })}
              </span>
              <span className="text-xs font-semibold text-fg-muted block">{t('stats.cutSuggestions')}</span>
              <ul className="space-y-1">
                {plan.cuts.slice(0, CUTS_SHOWN).map((card) => (
                  <li key={card.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate text-fg-secondary">
                      {card.copies}× {card.name}
                    </span>
                    <span className="tabular-nums font-semibold text-danger shrink-0">
                      −{formatPrice(card.price * card.copies, 'usd')}
                    </span>
                  </li>
                ))}
              </ul>
              {plan.cuts.length > CUTS_SHOWN ? (
                <span className="block text-xs text-fg-muted">
                  {t('deck.versionSummaryMore', { count: plan.cuts.length - CUTS_SHOWN })}
                </span>
              ) : null}
            </div>
          ) : (
            <span className="text-xs font-semibold text-success">{t('stats.withinBudget')}</span>
          ))}
      </div>

      {stats.mostExpensiveCards.length > 0 ? (
        <div className="space-y-1.5">
          <span className="text-xs font-semibold text-fg-muted flex items-center gap-1">
            <LuStar className="text-warning" />
            {t('stats.topExpensiveCards')}
          </span>
          <ol className="value-rows">
            {stats.mostExpensiveCards.map((card) => {
              const price = parseFloat(card.prices?.usd || '0');
              return (
                <li key={card.id} className="deck-row">
                  <span className="deck-row-art" aria-hidden="true">
                    <img src={getCardArtCropUrl(card)} alt="" loading="lazy" style={artView(card)} />
                  </span>
                  <span className="value-row-name">{localizedCardName(card)}</span>
                  <span className="deck-row-cost">
                    <span className="value-row-share">
                      {t('stats.shareOfDeck', { percent: formatNumber((price / stats.totalUsdPrice) * 100, 0) })}
                    </span>
                    {formatPrice(price, 'usd')}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      ) : null}
    </div>
  );
}
