import { createContext, useContext } from 'react';

export type EditorLeftView = 'search' | 'analysis';

interface EditorPaneState {
  /** What the editor's left pane shows: the card search, or the deck's analysis. */
  leftView: EditorLeftView;
  /** Shows the search, wherever it is: the left page, or a phone's Search tab. */
  openSearch: () => void;
  /** Where the analysis renders when the left pane shows it. */
  analysisSlot: HTMLElement | null;
}

/**
 * The two-pane editor's left pane, shared with the deck on its right: the analysis opens there,
 * beside the deck it describes, instead of in a window over it. Null outside the editor.
 */
export const EditorPaneContext = createContext<EditorPaneState | null>(null);

export const useEditorPane = () => useContext(EditorPaneContext);
