import { DragEvent, ReactNode, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuChartColumn, LuLayers, LuSearch, LuWandSparkles } from 'react-icons/lu';
import { Card } from '../../types/Card';
import { ADD_CARD_DRAG_TYPE } from '../card/CardItem';
import { EditorLeftView, EditorPaneContext } from './editorPaneContext';
import { SegmentedControl } from '../ui/SegmentedControl';
import { DeckAddedPill } from './DeckAddedPill';
import { FinishEditingButton } from './FinishEditingButton';
import { dispatchPendingAction } from '../../hooks/usePendingAction';

interface DeckEditWorkspaceProps {
  search: ReactNode;
  deck: ReactNode;
  /** Adds a card dropped from the search pane onto the deck side. */
  onDropCard?: (card: Card) => void;
  /** Suggestions read the deck, so an empty one has none to offer. */
  hasCards: boolean;
}

/**
 * Arena-style two-pane deck editor: card search on the left, the deck itself on
 * the right. Below `lg` (tablets too) the panes collapse behind a Search/Deck toggle so each
 * gets the full width on phones. Both panes scroll independently.
 */
export default function DeckEditWorkspace({ search, deck, onDropCard, hasCards }: DeckEditWorkspaceProps) {
  const { t } = useTranslation();
  const [mobileView, setMobileView] = useState<'search' | 'deck'>('search');
  const [isDropTarget, setIsDropTarget] = useState(false);
  // The left pane shows the search or, beside the deck it describes, the deck's analysis.
  const [leftView, setLeftView] = useState<EditorLeftView>('search');
  const [analysisSlot, setAnalysisSlot] = useState<HTMLElement | null>(null);
  const deckPaneRef = useRef<HTMLElement>(null);
  const pane = useMemo(
    () => ({
      leftView,
      openSearch: () => {
        setLeftView('search');
        setMobileView('search');
      },
      analysisSlot
    }),
    [leftView, analysisSlot]
  );

  const acceptsDrag = (e: DragEvent) => Boolean(onDropCard) && e.dataTransfer.types.includes(ADD_CARD_DRAG_TYPE);

  const handleDragOver = (e: DragEvent) => {
    if (!acceptsDrag(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    setIsDropTarget(true);
  };

  const handleDrop = (e: DragEvent) => {
    if (!acceptsDrag(e)) return;
    e.preventDefault();
    setIsDropTarget(false);
    const raw = e.dataTransfer.getData(ADD_CARD_DRAG_TYPE);
    if (!raw) return;
    try {
      onDropCard?.(JSON.parse(raw) as Card);
    } catch {
      // Ignore malformed drag payloads — nothing to add.
    }
  };

  return (
    <EditorPaneContext.Provider value={pane}>
      <div className="deck-edit-workspace">
        <div className="deck-edit-mobile-tabs">
          <button
            type="button"
            onClick={() => {
              setMobileView('search');
              setLeftView('search');
            }}
            aria-pressed={mobileView === 'search' && leftView === 'search'}
            className={`deck-edit-mobile-tab ${mobileView === 'search' && leftView === 'search' ? 'deck-edit-mobile-tab-active' : ''}`}
          >
            <LuSearch className="text-xs" aria-hidden="true" /> {t('search.searchButton')}
          </button>
          <button
            type="button"
            onClick={() => setMobileView('deck')}
            aria-pressed={mobileView === 'deck'}
            className={`deck-edit-mobile-tab ${mobileView === 'deck' ? 'deck-edit-mobile-tab-active' : ''}`}
          >
            <LuLayers className="text-xs" aria-hidden="true" /> {t('deck.editorDeckTab')}
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileView('search');
              setLeftView('analysis');
            }}
            aria-pressed={mobileView === 'search' && leftView === 'analysis'}
            className={`deck-edit-mobile-tab ${mobileView === 'search' && leftView === 'analysis' ? 'deck-edit-mobile-tab-active' : ''}`}
          >
            <LuChartColumn className="text-xs" aria-hidden="true" /> {t('deck.tabAnalysis')}
          </button>
          {hasCards ? (
            <button
              type="button"
              onClick={() => dispatchPendingAction('open-suggestions')}
              className="deck-edit-mobile-tab px-3.5"
              title={t('deck.suggestionsTitle')}
              aria-label={t('common.suggestions')}
            >
              <LuWandSparkles aria-hidden="true" />
            </button>
          ) : null}
          {/* In reach from both pages; a phone has it in the page menu. */}
          <FinishEditingButton className="max-sm:hidden" />
        </div>

        {/* Named regions: the same card can show in both panes, and a screen reader (or a test)
          needs to tell the search results from the deck. */}
        <div className="deck-edit-panes">
          <section
            aria-label={leftView === 'analysis' ? t('deck.tabAnalysis') : t('search.searchButton')}
            className={`deck-edit-pane-search ${mobileView === 'search' ? '' : 'hidden lg:block'}`}
          >
            <div className="deck-edit-left-row">
              <SegmentedControl
                ariaLabel={t('deck.editorLeftPane')}
                value={leftView}
                onChange={setLeftView}
                options={[
                  {
                    value: 'search',
                    label: (
                      <>
                        <LuSearch aria-hidden="true" /> {t('deck.editorSearchCards')}
                      </>
                    )
                  },
                  {
                    value: 'analysis',
                    label: (
                      <>
                        <LuChartColumn aria-hidden="true" /> {t('deck.tabAnalysis')}
                      </>
                    )
                  }
                ]}
                optionClassName="min-h-9 max-sm:min-h-11 gap-1.5 px-3 text-sm whitespace-nowrap max-sm:[&_svg]:hidden"
              />
              {hasCards ? (
                <button
                  type="button"
                  onClick={() => dispatchPendingAction('open-suggestions')}
                  className="deck-toolbar-btn max-sm:hidden"
                  title={t('deck.suggestionsTitle')}
                >
                  <LuWandSparkles className="text-xs shrink-0" aria-hidden="true" />
                  {t('common.suggestions')}
                </button>
              ) : null}
            </div>
            <div className={leftView === 'search' ? 'contents' : 'hidden'}>{search}</div>
            <div ref={setAnalysisSlot} className={leftView === 'analysis' ? 'deck-edit-analysis' : 'hidden'} />
          </section>
          <section
            aria-label={t('deck.currentDeck')}
            className={`deck-edit-pane-deck ${isDropTarget ? 'deck-edit-pane-deck-drop' : ''} ${mobileView === 'deck' ? '' : 'hidden lg:block'}`}
            onDragOver={handleDragOver}
            onDragLeave={() => setIsDropTarget(false)}
            onDrop={handleDrop}
            ref={deckPaneRef}
          >
            {deck}
            <DeckAddedPill paneRef={deckPaneRef} />
          </section>
        </div>
      </div>
    </EditorPaneContext.Provider>
  );
}
