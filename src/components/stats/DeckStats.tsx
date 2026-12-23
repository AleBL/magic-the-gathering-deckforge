import { useMemo, useState } from 'react';
import MatchLogPanel from './MatchLogPanel';
import SampleHandPanel from './SampleHandPanel';
import { useTranslation } from 'react-i18next';
import { LuX } from 'react-icons/lu';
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

type AnalysisChapter = 'doctor' | 'hand' | 'curve' | 'mana' | 'games' | 'cost';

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
  const [chapter, setChapter] = useState<AnalysisChapter>('doctor');
  const colorLabels = useColorLabels();

  const filteredCards = useMemo(() => filterCardsByStat(currentDeck, activeFilter), [currentDeck, activeFilter]);
  const stats = useMemo(() => computeDeckStatistics(currentDeck), [currentDeck]);

  if (currentDeck.length === 0) return null;

  const chapterItems: { id: AnalysisChapter; label: string }[] = [
    { id: 'doctor', label: t('stats.chapterDoctor') },
    { id: 'hand', label: t('stats.chapterHand') },
    { id: 'curve', label: t('stats.chapterCurve') },
    { id: 'mana', label: t('stats.chapterMana') },
    { id: 'games', label: t('stats.chapterGames') },
    { id: 'cost', label: t('stats.chapterCost') }
  ];

  // Cards behind a clicked bar, right under the charts that set it.
  const filteredList = activeFilter ? (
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
  ) : null;

  // One chapter at a time under a row of chapter names: eleven panels down one page had no
  // single focus, and the price sat at the bottom of a long scroll inside a closed block.
  return (
    <div className="deck-stats-container">
      {/* The chapters as one segmented row; on a phone, where six names wrapped to three lines
          of pills, a chooser. */}
      <nav className="analysis-chapters max-sm:hidden!" aria-label={t('stats.chapters')}>
        {chapterItems.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={chapter === id}
            className="analysis-chapter"
            onClick={() => setChapter(id)}
          >
            {label}
          </button>
        ))}
      </nav>
      <label className="analysis-chapter-select sm:hidden">
        <span className="font-display text-sm text-accent">{t('stats.chapters')}</span>
        <select
          value={chapter}
          onChange={(event) => setChapter(event.target.value as AnalysisChapter)}
          className="h-11 min-w-0 flex-1 rounded-lg border border-line-strong bg-surface-1 px-2 text-sm text-fg"
        >
          {chapterItems.map(({ id, label }) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </label>

      {chapter === 'doctor' ? <DeckDoctorPanel currentDeck={currentDeck} stats={stats} /> : null}
      {chapter === 'hand' ? <SampleHandPanel currentDeck={currentDeck} /> : null}
      {chapter === 'curve' ? (
        <>
          <p className="mb-5 text-sm text-fg-muted">{t('stats.barHint')}</p>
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
          {filteredList}
        </>
      ) : null}
      {chapter === 'mana' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-10">
          <ManaBaseOptimizerPanel stats={stats} onApplySuggestedLands={onApplySuggestedLands} />
          <ManaPipAnalysisPanel stats={stats} colorLabels={colorLabels} />
        </div>
      ) : null}
      {chapter === 'games' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-10">
          {deckId ? <MatchLogPanel deckId={deckId} /> : null}
          {/* Distinct from the Deck Doctor, which scores opening hands: this one plays turns,
              takes mulligans and checks colours. */}
          <PlayoutPanel currentDeck={currentDeck} />
        </div>
      ) : null}
      {chapter === 'cost' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-10">
          <BudgetEstimatorPanel stats={stats} />
          <RarityPanel stats={stats} />
        </div>
      ) : null}
    </div>
  );
}

export default DeckStats;
