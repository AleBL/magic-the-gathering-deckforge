import { useEffect, useRef } from 'react';
import { deckIdOfRoute, deckRoute, TAB_ROUTES, tabOfRoute } from '../constants/routes';
import { goTo, listenToRoutes } from '../services/backStack';
import { useDeckStore } from '../store/useDeckStore';

interface UseDeckRouteParams {
  editingDeckId: string | null;
  selectedDeckId: string | null;
  onFinishEditing: () => void;
  /** Leaves the open deck, edited or not, for the list. */
  onShowList: () => void;
}

/** Keeps the address and the open deck together: opening a deck names it, and Back or Forward opens what it names. */
export function useDeckRoute({ editingDeckId, selectedDeckId, onFinishEditing, onShowList }: UseDeckRouteParams): void {
  const pendingOpenDeckId = useDeckStore((state) => state.pendingOpenDeckId);
  const setPendingOpenDeckId = useDeckStore((state) => state.setPendingOpenDeckId);

  const openRoute = editingDeckId
    ? deckRoute(editingDeckId, true)
    : selectedDeckId
      ? deckRoute(selectedDeckId)
      : TAB_ROUTES.deck;
  // Entering the page, the deck's address takes the place of the plain "decks" one, so Back returns
  // to the page the reader came from.
  const hasAddress = useRef(false);
  useEffect(() => {
    if (pendingOpenDeckId) return;
    goTo(openRoute, { replace: !hasAddress.current });
    hasAddress.current = true;
  }, [openRoute, pendingOpenDeckId]);

  const followRoute = (route: string) => {
    if (tabOfRoute(route) !== 'deck' || route === openRoute) return;
    const deckId = deckIdOfRoute(route);
    // Back from the editor is Done: every change is already saved.
    if (editingDeckId) onFinishEditing();
    if (!deckId) onShowList();
    else if (deckId !== editingDeckId && deckId !== selectedDeckId) setPendingOpenDeckId(deckId);
  };
  const followRouteRef = useRef(followRoute);
  useEffect(() => {
    followRouteRef.current = followRoute;
  });
  useEffect(() => listenToRoutes((route) => followRouteRef.current(route)), []);
}
