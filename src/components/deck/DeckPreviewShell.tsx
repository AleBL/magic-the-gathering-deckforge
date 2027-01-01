import { ReactNode, useEffect, useRef, useState } from 'react';

interface DeckPreviewShellProps {
  /** Deck identity: a name and its metadata, or the editing/unsaved state. */
  header: ReactNode;
  /** View options and the action bar. Omitted when there is nothing to act on. */
  controls?: ReactNode;
  /**
   * `editing` gives the deck's name a line of its own under the status and the actions: beside
   * them, in the editor's half-width pane, it was squeezed to "01 · BU…".
   */
  layout?: 'inline' | 'editing';
  /** Analysis and notes: name, format and size share one line, and the art stays with the cards. */
  compact?: boolean;
  children: ReactNode;
}

/**
 * The frame both deck previews share: the panel surface and the sticky header that holds
 * identity on the left and controls on the right.
 *
 * `DeckPreview` used to return this markup from two places — once for a saved deck, once for
 * the working deck — with only the header content genuinely differing. Extracting the frame
 * keeps the two headers free to be different without the surrounding chrome being written out
 * twice and drifting apart.
 */
export function DeckPreviewShell({
  header,
  controls,
  layout = 'inline',
  compact = false,
  children
}: DeckPreviewShellProps) {
  // Whether the header is pinned: a sentinel at the section's top leaves view as the list
  // scrolls under the header. On a phone the pinned header then keeps the name on one line and
  // drops the format line (components.css), so the list is not read through a 140px strip.
  const sentinelRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const sentinel = sentinelRef.current;
    const header = headerRef.current;
    if (!sentinel || !header || typeof IntersectionObserver === 'undefined') return undefined;
    // The height its words take, unpinned: the CSS pins it by that, and the list keeps its place.
    const measure = new ResizeObserver(([entry]) => {
      if (header.dataset.stuck) return;
      header.parentElement?.style.setProperty('--header-h', `${entry.borderBoxSize[0].blockSize}px`);
    });
    measure.observe(header, { box: 'border-box' });
    const observer = new IntersectionObserver(([entry]) => {
      // Out of view above, not below (the section can start under the fold).
      setStuck(!entry.isIntersecting && entry.boundingClientRect.top < window.innerHeight / 2);
    });
    observer.observe(sentinel);
    return () => {
      measure.disconnect();
      observer.disconnect();
    };
  }, []);

  // No rail down the edge while editing: the editing badge and the banner above already say
  // it, and a stripe down one side of a panel is decoration the design system rules out.
  return (
    <div className="deck-preview-section relative">
      <div
        ref={sentinelRef}
        className="deck-header-sentinel pointer-events-none absolute top-0 h-px w-px"
        aria-hidden="true"
      />
      <div
        ref={headerRef}
        data-stuck={stuck || undefined}
        data-compact={compact || undefined}
        className={`panel-header panel-header-inline panel-header-sticky relative ${
          layout === 'editing' ? 'panel-header-editing' : ''
        }`}
      >
        {/* `min-w-0` so a long deck name truncates instead of pushing the controls off. On a
            phone it also takes the free width, so the one control there stays beside it. */}
        <div className="panel-header-identity min-w-0 max-sm:flex-1">{header}</div>
        {/* `shrink-0`: the name gives way, not the actions; shrunk, their labels ran into
            each other ("Playt", "Edit") at 820px. */}
        {controls ? (
          <div className="panel-header-controls flex shrink-0 flex-wrap gap-2 items-center">{controls}</div>
        ) : null}
      </div>
      {children}
    </div>
  );
}
