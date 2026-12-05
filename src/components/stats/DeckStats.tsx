import { useMemo, useState } from 'react';
import MatchLogPanel from './MatchLogPanel';
import SampleHandPanel from './SampleHandPanel';
import { useTranslation } from 'react-i18next';
import { LuChevronRight, LuX } from 'react-icons/lu';
import { Card } from '../../types/Card';
import CardItem from '../card/CardItem';
import { computeDeckStatistics, filterCardsByStat, StatFilter } from '../../utils/deckStatistics';
import { useColorLabels } from '../stats/colorLabels';
import { ManaCurvePanel } from '../stats/ManaCurvePanel';
import { ColorDistributionPanel } from '../stats/ColorDistributionPanel';
import { TypesBreakdownPanel } from '../stats/TypesBreakdownPanel';
import { ManaBaseOptimizerPanel } from '../stats/ManaBaseOptimizerPanel';
import { ManaPipAnalysisPanel } from '../stats/ManaPipAnalysisPanel';
import { BudgetEstimatorPanel } from '../stats/BudgetEstimatorPanel';
import { RarityPanel } from '../stats/RarityPanel';
import { DeckDoctorPanel } from '../stats/DeckDoctorPanel';
import { PlayoutPanel } from '../stats/PlayoutPanel';

interface DeckStatsProps {
  currentDeck: Card[];
  /** A saved deck's id; the match log only exists for saved decks. */
  deckId?: string;
  onApplySuggestedLands?: (landCounts: Record<string, number>) => void;
  renderFilteredCards?: (cards: Card[]) => React.ReactNode;
}

function DeckStats({ currentDeck, deckId, onApplySuggestedLands, renderFilteredCards }: DeckStatsProps) {
  const { t } = useTranslation();
  const [activeFilter, setActiveFilter] = useState<StatFilter | null>(null);
  const colorLabels = useColorLabels();

  const filteredCards = useMemo(() => filterCardsByStat(currentDeck, activeFilter), [currentDeck, activeFilter]);
  const stats = useMemo(() => computeDeckStatistics(currentDeck), [currentDeck]);

  if (currentDeck.length === 0) return null;

  return (
    <div className="deck-stats-container">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-10 mb-10">
        <DeckDoctorPanel currentDeck={currentDeck} stats={stats} />
        <SampleHandPanel currentDeck={currentDeck} />
        {deckId ? <MatchLogPanel deckId={deckId} /> : null}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-10">
        <ManaCurvePanel stats={stats} activeFilter={activeFilter} setActiveFilter={setActiveFilter} />
        <ColorDistributionPanel
          stats={stats}
          colorLabels={colorLabels}
          activeFilter={activeFilter}
          setActiveFilter={setActiveFilter}
        />
        <TypesBreakdownPanel stats={stats} activeFilter={activeFilter} setActiveFilter={setActiveFilter} />
      </div>

      {/* Right under the charts that set it: clicking a bar used to list the cards at the very
          bottom of the page, out of view. */}
      {activeFilter ? (
        <div className="mt-6 pt-6 border-t border-line animate-fadeIn">
          <div className="flex justify-between items-center mb-4">
            <h4 className="font-semibold text-lg text-fg">
              {t('search.filteredCards')} ({filteredCards.length})
            </h4>
            <button
              onClick={() => setActiveFilter(null)}
              className="text-xs flex items-center gap-1.5 text-fg-secondary hover:text-danger font-semibold px-3 py-1.5 bg-surface-2 rounded-lg transition-colors"
            >
              <LuX />
              {t('search.clearFilter')}
            </button>
          </div>
          {renderFilteredCards ? (
            renderFilteredCards(filteredCards)
          ) : (
            <div className="flex flex-wrap gap-2">
              {filteredCards.map((card) => (
                <div key={card.id} className="w-[146px] shrink-0">
                  <CardItem card={card} size="small" />
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* The verdict and the main charts lead; the rest is evidence on request. Eleven panels at
          once had no single focus. */}
      <details className="group mt-6 border-t border-line pt-4">
        <summary className="cursor-pointer select-none list-none flex items-center gap-2 text-sm font-semibold text-fg-secondary hover:text-fg">
          <LuChevronRight className="transition-transform group-open:rotate-90" aria-hidden="true" />
          {t('stats.moreAnalysis')}
        </summary>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-line mt-6 text-left">
          <ManaBaseOptimizerPanel stats={stats} onApplySuggestedLands={onApplySuggestedLands} />
          <ManaPipAnalysisPanel stats={stats} colorLabels={colorLabels} />
          {/* Sits beside the analytic mana panels. Distinct from the Deck Doctor above, which
              scores opening hands: this one plays turns, takes mulligans and checks colors. */}
          <PlayoutPanel currentDeck={currentDeck} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-line mt-6 text-left">
          <BudgetEstimatorPanel stats={stats} />
        </div>

        <div className="grid grid-cols-1 gap-6 pt-6 border-t border-line mt-6 text-left">
          <RarityPanel stats={stats} />
        </div>
      </details>
    </div>
  );
}

export default DeckStats;
