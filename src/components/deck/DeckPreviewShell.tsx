import { ReactNode } from 'react';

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
export function DeckPreviewShell({ header, controls, layout = 'inline', children }: DeckPreviewShellProps) {
  // No rail down the edge while editing: the editing badge and the banner above already say
  // it, and a stripe down one side of a panel is decoration the design system rules out.
  return (
    <div className="deck-preview-section relative">
      <div
        className={`panel-header panel-header-inline panel-header-sticky relative ${
          layout === 'editing' ? 'panel-header-editing' : ''
        }`}
      >
        {/* `min-w-0` so a long deck name truncates instead of pushing the controls off. On a
            phone it also takes the free width, so the one control there stays beside it. */}
        <div className="panel-header-identity min-w-0 max-sm:flex-1">{header}</div>
        {controls ? <div className="panel-header-controls flex flex-wrap gap-2 items-center">{controls}</div> : null}
      </div>
      {children}
    </div>
  );
}
