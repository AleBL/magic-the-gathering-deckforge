import { RefObject, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuArrowDown, LuArrowUp } from 'react-icons/lu';
import { APP_EVENTS, onAppEvent } from '../../constants/appEvents';
import { useVisualEffects } from '../../hooks/useVisualEffects';

/** How long the pointer to a card added out of view stays up. */
const SHOWN_MS = 5000;
/** How many frames to wait for the added card's row to be rendered. */
const MAX_FRAMES = 20;

interface Pointer {
  readonly id: string;
  readonly name: string;
  readonly direction: 'up' | 'down';
}

/** The visible part of the deck's page: the page itself, clipped to the window. */
function visibleBounds(pane: HTMLElement): { top: number; bottom: number } {
  const rect = pane.getBoundingClientRect();
  return { top: Math.max(rect.top, 0), bottom: Math.min(rect.bottom, window.innerHeight) };
}

function rowOf(pane: HTMLElement, id: string): HTMLElement | null {
  return pane.querySelector<HTMLElement>(`[data-deck-card-id="${CSS.escape(id)}"]`);
}

/**
 * In the editor, a card added from the search may land in a section below (or above) what the
 * deck's page shows, and only the toast in the corner said it happened. A pill at the foot of the
 * page names it ("↓ Counterspell") and, pressed, brings its row into view and lights it.
 */
export function DeckAddedPill({ paneRef }: { readonly paneRef: RefObject<HTMLElement | null> }) {
  const { t } = useTranslation();
  const { motionEnabled } = useVisualEffects();
  const [pointer, setPointer] = useState<Pointer | null>(null);

  useEffect(
    () =>
      onAppEvent(APP_EVENTS.cardAdded, ({ id, name }) => {
        // The row arrives a commit or two later (the list animates its entries in an effect):
        // look for it frame by frame, for a few frames.
        const look = (framesLeft: number) => {
          const pane = paneRef.current;
          // A page that is not on screen (the phone's other tab) has nothing to point into.
          if (!pane || pane.offsetParent === null) return;
          const row = rowOf(pane, id);
          if (!row) {
            if (framesLeft > 0) requestAnimationFrame(() => look(framesLeft - 1));
            return;
          }
          const bounds = visibleBounds(pane);
          const rect = row.getBoundingClientRect();
          if (rect.top >= bounds.bottom - 8) setPointer({ id, name, direction: 'down' });
          else if (rect.bottom <= bounds.top + 8) setPointer({ id, name, direction: 'up' });
          else setPointer(null);
        };
        requestAnimationFrame(() => look(MAX_FRAMES));
      }),
    [paneRef]
  );

  useEffect(() => {
    if (!pointer) return undefined;
    const timer = window.setTimeout(() => setPointer(null), SHOWN_MS);
    return () => window.clearTimeout(timer);
  }, [pointer]);

  if (!pointer) return null;

  const Arrow = pointer.direction === 'down' ? LuArrowDown : LuArrowUp;
  const goToCard = () => {
    const pane = paneRef.current;
    const row = pane ? rowOf(pane, pointer.id) : null;
    setPointer(null);
    if (!row) return;
    row.scrollIntoView({ block: 'center', behavior: motionEnabled ? 'smooth' : 'auto' });
    // Lit again on arrival: its own entering tint has faded by now.
    row.classList.remove('deck-row-found');
    void row.offsetWidth;
    row.classList.add('deck-row-found');
  };

  return (
    <div className="deck-added-pill-slot">
      <button type="button" className="deck-added-pill" onClick={goToCard}>
        <Arrow aria-hidden="true" className="shrink-0" />
        <span className="truncate">{pointer.name}</span>
        <span className="sr-only">{t('deck.showAddedCard')}</span>
      </button>
    </div>
  );
}
