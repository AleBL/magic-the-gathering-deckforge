import { AppTab } from '../types';

/** The part of the address after the site: each page, each deck and its editor have one. */
export const TAB_ROUTES: Record<AppTab, string> = { search: '#search', deck: '#decks', collection: '#collection' };

export const deckRoute = (deckId: string, isEditing = false): string =>
  `${TAB_ROUTES.deck}/${encodeURIComponent(deckId)}${isEditing ? '/edit' : ''}`;

export function tabOfRoute(route: string): AppTab {
  const page = route.split('/')[0];
  if (page === TAB_ROUTES.deck) return 'deck';
  return page === TAB_ROUTES.collection ? 'collection' : 'search';
}

/** The deck an address names, or null for any other page and for an address typed wrong. */
export function deckIdOfRoute(route: string): string | null {
  const [page, deckId] = route.split('/');
  if (page !== TAB_ROUTES.deck || !deckId) return null;
  try {
    return decodeURIComponent(deckId);
  } catch {
    return null;
  }
}
