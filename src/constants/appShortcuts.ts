export interface AppShortcut {
  readonly keys: readonly string[];
  readonly labelKey: string;
}

export interface ShortcutGroup {
  readonly titleKey: string;
  readonly shortcuts: readonly AppShortcut[];
}

/**
 * The app-wide shortcuts, in one list for every place that shows them. The help menu kept its
 * own copy and listed three of the five, so the two references disagreed.
 */
export const APP_SHORTCUTS: readonly AppShortcut[] = [
  { keys: ['Ctrl', 'K'], labelKey: 'commandPalette.title' },
  { keys: ['/'], labelKey: 'commandPalette.goToSearch' },
  { keys: ['Ctrl', 'S'], labelKey: 'commandPalette.saveDeck' },
  { keys: ['?'], labelKey: 'commandPalette.shortcuts' }
];

/** The playtest's own keys, shown over its table and in the full list. */
export const PLAYTEST_SHORTCUTS: readonly AppShortcut[] = [
  { keys: ['D'], labelKey: 'playtest.drawCard' },
  { keys: ['S'], labelKey: 'playtest.shuffle' },
  { keys: ['T'], labelKey: 'playtest.nextTurn' },
  { keys: ['U'], labelKey: 'playtest.untapAll' },
  { keys: ['F'], labelKey: 'tokens.summonToken' },
  { keys: ['Ctrl', 'Z'], labelKey: 'playtest.undo' },
  { keys: ['Ctrl', 'Y'], labelKey: 'playtest.redo' }
];

/** Everything a key does, by where it works. */
export const SHORTCUT_GROUPS: readonly ShortcutGroup[] = [
  { titleKey: 'commandPalette.keysEverywhere', shortcuts: APP_SHORTCUTS },
  {
    titleKey: 'commandPalette.keysCards',
    shortcuts: [
      { keys: ['←', '→', '↑', '↓'], labelKey: 'commandPalette.keyWalk' },
      { keys: ['Enter'], labelKey: 'commandPalette.keyOpen' },
      { keys: ['+'], labelKey: 'commandPalette.keyAdd' },
      { keys: ['-'], labelKey: 'commandPalette.keyRemove' },
      { keys: ['Shift', 'commandPalette.keyClick'], labelKey: 'commandPalette.keyPlayset' }
    ]
  },
  {
    titleKey: 'commandPalette.keysSheet',
    shortcuts: [
      { keys: ['←', '→'], labelKey: 'commandPalette.keyStep' },
      { keys: ['Esc'], labelKey: 'common.close' }
    ]
  },
  { titleKey: 'commandPalette.keysPlaytest', shortcuts: PLAYTEST_SHORTCUTS }
];
