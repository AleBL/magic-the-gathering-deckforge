export interface AppShortcut {
  readonly keys: readonly string[];
  readonly labelKey: string;
}

/**
 * The app-wide shortcuts, in one list for every place that shows them. The help menu kept its
 * own copy and listed three of the five, so the two references disagreed.
 */
export const APP_SHORTCUTS: readonly AppShortcut[] = [
  { keys: ['Ctrl', 'K'], labelKey: 'commandPalette.title' },
  { keys: ['Ctrl', 'F'], labelKey: 'commandPalette.goToSearch' },
  { keys: ['Ctrl', 'S'], labelKey: 'commandPalette.saveDeck' },
  { keys: ['Ctrl', 'P'], labelKey: 'commandPalette.playtest' },
  { keys: ['?'], labelKey: 'commandPalette.shortcuts' }
];
