import { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import CardSearch from './components/card/CardSearch';
import EditingDeckBanner from './components/deck/EditingDeckBanner';
import { AppTab } from './types';
import { fetchSymbols } from './utils/symbolHelper';
import useToast from './hooks/useToast';
import { useUpdateNotice } from './hooks/useUpdateNotice';
import { useShortcuts } from './hooks/useShortcuts';
import RootLayout from './components/layout/RootLayout';
import { useDeckStore } from './store/useDeckStore';
import { dispatchPendingAction } from './hooks/usePendingAction';
import { extractShareParam, SHARE_PARAM } from './services/deckShare';
import { refreshSavedCards } from './services/savedCardRefresh';
import { useDeckActions } from './hooks/useDeckActions';
import { useVisualEffects } from './hooks/useVisualEffects';
import useOnlineStatus from './hooks/useOnlineStatus';
import ErrorBoundary from './components/ui/ErrorBoundary';
import { APP_EVENTS, emitAppEvent, onAppEvent } from './constants/appEvents';
import { PageSkeleton } from './components/ui/PageSkeleton';
import { currentRoute, goTo, listenToRoutes } from './services/backStack';
import { deckIdOfRoute, TAB_ROUTES, tabOfRoute } from './constants/routes';
import { applyTextSize, readTextSize } from './utils/textSize';
import { applyDeskColor, readDeskColor } from './utils/deskColor';

// 'search' is the landing tab and stays in the entry chunk so first paint costs no
// extra round trip. The other two are split out and then warmed on idle below, so
// switching tabs still feels instant without their cost landing on startup.
const DeckManager = lazy(() => import('./components/deck/DeckManager'));
const CollectionManager = lazy(() => import('./components/collection/CollectionManager'));

/** The book's tabs, left to right: a change to a later one turns the page forward. */
const TAB_ORDER: AppTab[] = ['search', 'deck', 'collection'];

/** Pull the deferred tab chunks into cache once the app is done booting. */
const prefetchTabs = () => {
  void import('./components/deck/DeckManager');
  void import('./components/collection/CollectionManager');
};

applyTextSize(readTextSize());
applyDeskColor(readDeskColor());

function App() {
  const { t, i18n } = useTranslation();
  const { motionEnabled } = useVisualEffects();
  const [activeTab, setActiveTab] = useState<AppTab>(() => tabOfRoute(currentRoute()));
  const setPendingOpenDeckId = useDeckStore((state) => state.setPendingOpenDeckId);

  // Back, Forward and a reload: the page the address names, and its deck. With the decks page
  // already on screen, it follows the address itself.
  useEffect(() => {
    setPendingOpenDeckId(deckIdOfRoute(currentRoute()));
    return listenToRoutes((route, previous) => {
      setActiveTab(tabOfRoute(route));
      if (tabOfRoute(previous) !== 'deck') setPendingOpenDeckId(deckIdOfRoute(route));
    });
  }, [setPendingOpenDeckId]);
  useEffect(() => {
    if (tabOfRoute(currentRoute()) !== activeTab) goTo(TAB_ROUTES[activeTab]);
  }, [activeTab]);

  // Which way the last tab change went, so the new page comes in from that side (a page turn).
  const [tabTurn, setTabTurn] = useState<{ tab: AppTab; turn: 'forward' | 'back' | null }>({
    tab: activeTab,
    turn: null
  });
  if (tabTurn.tab !== activeTab) {
    setTabTurn({
      tab: activeTab,
      turn: TAB_ORDER.indexOf(activeTab) > TAB_ORDER.indexOf(tabTurn.tab) ? 'forward' : 'back'
    });
  }
  const { toasts, showToast, dismissToast } = useToast();
  useUpdateNotice(showToast);
  const isOnline = useOnlineStatus();

  const editingDeck = useDeckStore((state) => state.editingDeck);
  const setPendingSharedDeck = useDeckStore((state) => state.setPendingSharedDeck);

  const { handleAddToDeck, handleAddTokenToDeck } = useDeckActions(showToast);

  const handleSearchFocus = useCallback(() => {
    setActiveTab('search');
    dispatchPendingAction('focus-search');
  }, []);

  const handleSaveDeck = useCallback(() => {
    setActiveTab('deck');
    dispatchPendingAction('save-deck');
  }, []);

  const handleEscape = useCallback(() => {
    emitAppEvent(APP_EVENTS.escape);
  }, []);

  useShortcuts({
    onSearchFocus: handleSearchFocus,
    onEscape: handleEscape,
    onSaveDeck: handleSaveDeck
  });

  // On startup, a `?deck=` share link hands its payload to the deck manager and
  // is stripped from the address bar so a refresh doesn't re-import it.
  useEffect(() => {
    const encoded = extractShareParam(window.location.search);
    if (!encoded) return;
    setPendingSharedDeck(encoded);
    setActiveTab('deck');
    const url = new URL(window.location.href);
    url.searchParams.delete(SHARE_PARAM);
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
  }, [setPendingSharedDeck]);

  // Once the first screen has settled: it reads every deck and the whole collection.
  useEffect(() => {
    const timer = setTimeout(() => void refreshSavedCards(), 5000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    fetchSymbols();

    return onAppEvent(APP_EVENTS.toast, ({ message, variant, action }) => showToast(message, variant, action));
  }, [showToast]);

  // Detached views (e.g. the collection's empty state) can request a tab
  // switch without receiving the setter through props.
  useEffect(() => {
    return onAppEvent(APP_EVENTS.navigateTab, (tab) => {
      if (tab === 'search' || tab === 'deck' || tab === 'collection') {
        setActiveTab(tab);
        if (tab === 'search') dispatchPendingAction('focus-search');
      }
    });
  }, []);

  useEffect(() => {
    document.documentElement.lang = i18n.language || 'en';
  }, [i18n.language]);

  useEffect(() => {
    const idle = window.requestIdleCallback;
    if (idle) {
      const handle = idle(prefetchTabs);
      return () => window.cancelIdleCallback?.(handle);
    }
    // Safari (< 17) has no requestIdleCallback; a short timeout is close enough.
    const timer = window.setTimeout(prefetchTabs, 2000);
    return () => window.clearTimeout(timer);
  }, []);

  const wasOfflineRef = useRef(false);
  useEffect(() => {
    if (!isOnline) {
      wasOfflineRef.current = true;
      return;
    }
    if (wasOfflineRef.current) {
      wasOfflineRef.current = false;
      showToast(t('common.backOnline'), 'success');
    }
  }, [isOnline, showToast, t]);

  return (
    <RootLayout
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      toasts={toasts}
      onDismissToast={dismissToast}
      isOnline={isOnline}
    >
      {/* h-full keeps the h-full/flex chain from .page-container intact so each
          view's own body (workspace-body / results area) is the scroll container;
          without it this wrapper grows to content height and .main-content
          (overflow-hidden) clips everything below the fold. */}
      <div key={activeTab} className={motionEnabled && tabTurn.turn ? `view-turn-${tabTurn.turn} h-full` : 'h-full'}>
        {activeTab === 'search' ? (
          // While a deck is edited, its line heads the search page: the results go into it.
          <div className="flex h-full flex-col">
            <EditingDeckBanner />
            <div className="min-h-0 flex-1">
              <CardSearch
                onAddToDeck={handleAddToDeck}
                onAddTokenToDeck={handleAddTokenToDeck}
                activeFormat={editingDeck.deckFormat}
              />
            </div>
          </div>
        ) : (
          // Scoped so a failed IndexedDB read inside one tab degrades that tab instead of
          // the whole app: Dexie's useLiveQuery throws during render, and the only other
          // boundary is the root one in main.tsx.
          <ErrorBoundary variant="section">
            <Suspense fallback={<PageSkeleton />}>
              {activeTab === 'collection' ? <CollectionManager /> : <DeckManager showToast={showToast} />}
            </Suspense>
          </ErrorBoundary>
        )}
      </div>
    </RootLayout>
  );
}

export default App;
