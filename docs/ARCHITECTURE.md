# Architecture Guide

This document provides a high-level overview of MTG Deck Forge's architecture, focusing on data flow, state management, persistence, and integrations.

## Core Concepts

### **Data Flow (App → Store → DB → API)**

```
React Component
  │
  ├─→ User Action (click, type, submit)
  │
  ├─→ Custom Hook (useCardSearch, useDeckManager, etc.)
  │
  ├─→ Zustand Store (useDeckStore)
  │   └─→ Immutable state update
  │
  ├─→ Services (deckImportService, fileDownload)
  │   └─→ External API calls or file I/O
  │
  └─→ Dexie (IndexedDB)
      └─→ Persist to browser database
```

### **Example: Adding a Card to Deck**

1. User clicks "Add" under a card in the search grid (`CardAddBar`) or "Add to deck" in the card detail
2. `useDeckActions.handleAddToDeck(card)` is invoked
3. `useDeckStore.addCard(card)` updates state; with no deck open, the store gives the workspace
   a new id and the "Unnamed deck" name, so a deck exists from its first card
4. The store subscriber writes the session to localStorage (`draftStorage`) and schedules an
   autosave of the deck (`deckAutosave.scheduleDeckWrite`) — see [Autosave](#autosave)
5. `fetchRelatedTokens` adds the card's tokens: only `all_parts` entries that are tokens
   (`component: 'token'`) or emblems (`isTokenPart`)
6. `useToast` names the card and the deck it went into

## State Management: Zustand

**File**: `src/store/useDeckStore.ts`

**Global State Shape**:
```typescript
DeckStoreState {
  currentDeck: Card[]                          // Cards in workspace
  currentDeckRelatedTokens: DeckRelatedToken[] // Auto-populated tokens
  editingDeck: EditingDeckState {
    deckId: string | null
    deckName: string
    deckFormat: DeckFormat                     // Standard, Modern, Commander, etc.
    deckNotes?: string
  }
  pendingAction: PendingAction | null          // Cross-component command channel — see below
}
```

### The `pendingAction` command channel

Emitters that have no path to the owning component — keyboard shortcuts, the command
palette, and the navbar's mobile page menu (which below `sm` replaces the on-screen
toolbars entirely) — park a command on `pendingAction`; whichever mounted component owns
that command runs it and clears the channel.

Both halves live in `src/hooks/usePendingAction.ts`:

```typescript
usePendingAction({ 'finish-editing': handleFinishEditing })  // receive
dispatchPendingAction('focus-search')                     // send
```

Rules that hold the channel together:

- **One owner per command.** A command with no handler in the receiving component is left
  on the channel — clearing it would swallow it before its owner ever saw it.
- **`PendingAction` is a union, not `string`,** so a typo'd command fails to compile.
- **Handlers are read through a ref.** They are rebuilt every render, so listing them as
  dependencies would re-run the effect constantly; the effect must fire when a *command
  arrives*, not when unrelated state changes.

Current owners: `CardSearch` (`focus-search`), `SearchFilters` (`open-search-filters`),
`DeckPreview` (`playtest-deck`, `print-proxies`), `DeckImports` (the three `import-…` ones),
`CollectionManager` (`show-collection-…`), `DeckManager` (the rest).

**Key Mutations**:
- `addCard(card)` → Add card to currentDeck
- `removeCard(card)` → Remove one copy of the card's row and auto-cleanup related tokens
- `updateCardZone(entryId, zone)` → Move the entry's row: its printing's copies in the same zone
- `updateCard(updatedCard)` → Swap printing, foiling, etc.
- `toggleCommander(entryId)` → Mark/unmark commander (enforces 1 or 2 max)
- `loadDeckToEdit(deck)` → Populate edit state

**Why Zustand?**:
- Minimal boilerplate, no providers needed in most cases
- Immutable updates prevent accidental mutations
- Fine-grained subscriptions (components only re-render on relevant changes)
- Supports both React and plain JS

## Persistence: Dexie (IndexedDB)

**File**: `src/db/database.ts`

**Schema** (v5 — the indexed keys; every other field rides along unindexed. v5 changed no
store: its upgrade repairs card ids that old imports suffixed with a uuid, in decks and in
version snapshots):
```javascript
decks:        'id, name, format, createdAt'
collection:   'id, oracleId, name, set, rarity, updatedAt'
deckVersions: 'id, deckId, createdAt'
matches:      'id, deckId, playedAt'
```

A deck row carries its `cards` (`Card[]`) and `tokens` inline as JSON. A card's `id` is
always its Scryfall printing, shared by every copy of that printing; `instanceId` tells the
copies apart. The list groups by `id`, so a copy with its own `id` shows as a separate row. A collection row is
**one printing**, keyed by the Scryfall card id, with `oracleId` indexed so every printing of
the same card can be found in one query — that index is what lets a card's badge show both
"this printing" and "all printings" without a second read per card.

**Usage**:
- `useDeckManager` loads the library and runs its actions; the editor's writes go through `deckAutosave`
- Full offline support: once a deck is saved, it's available without internet
- Auto-migrations handled by Dexie version bumps; unlisted stores survive an upgrade untouched
- `profileBackup.ts` exports/imports all three tables as one envelope, restoring inside a
  single `rw` transaction so a failed merge leaves nothing half-written. Preferences come back only
  when the file replaces the profile, after the transaction; the ones with no room are reported

### Autosave

**Files**: `src/store/deckAutosave.ts`, `src/store/draftStorage.ts`

The deck open in the editor *is* the stored deck; there is no Save button and no unsaved state.

- Every change to the working copy schedules one write to `decks` 500 ms later; quick changes
  (a playset added in four clicks) fold into one write of the latest copy. The write keeps the
  library's fields (cover, tags, created date) and names an empty deck "Unnamed deck".
- `useAutosaveStatus` (`idle | saving | saved | error`) drives `AutosaveIndicator`, shown in the
  desktop toolbar, in the editor header on phones and in the Search tab's editing banner.
- A snapshot goes into `deckVersions` when a deck is opened, when it is left (Done, another deck
  opened, deleted), on "Save a version" (Ctrl+S), and before a version is restored.
  `snapshotDeck` lands the waiting write first and skips a snapshot identical to the last one.
- `draftStorage` keeps the session (which deck is open, and its working copy) in localStorage,
  written synchronously on `pagehide`, so a reload or a crash reopens the same deck.
- Deleting a deck calls `discardDeckWrite` first, so a write still waiting cannot bring it back.
- Every write stamps the deck with a new `revision`. The editor follows the stored deck
  (`liveQuery`) and takes in what another window or a restored backup wrote. If this window has
  changes of its own, they are saved and the version they replace goes to `deckVersions`.

### Saved card data

**File**: `src/services/savedCardRefresh.ts`

Decks and the collection keep a copy of each card, so its prices and legalities age. Once a day,
a few seconds after the app opens online, `refreshSavedCards` asks Scryfall for the saved
printings (75 per request, through the shared request queue) and updates only `prices`,
`legalities` and `fallbackPrices`. The date is kept in localStorage and shown on the collection's
value. Restoring a backup clears it, so restored cards are refreshed on the next start.

**Why Dexie?**:
- Thin wrapper over IndexedDB API
- Promises-based (no callbacks)
- Type-safe queries
- React hooks support via `dexie-react-hooks`

## External Integrations

### **Scryfall API** (via `scryfall-sdk`)

**Integration Points**:
- `useCardSearch` → `/cards/search` endpoint (debounced)
- `useCardPrints` → Get alternative printings for a card
- `useCardRelatedTokens` → Find tokens generated by card effects
- Legality checks → Query format restrictions (Standard, Modern, Commander, etc.)

**Error Handling**:
- Debounced requests to avoid rate limiting
- Fallback UI when API is down
- Cached results in Zustand for quick re-renders

### **File Import/Export**

**Services**:
- `deckImportService.ts` → Parse MTG Arena format (`.txt`), `.DEC` files
- `fileDownload.ts` → Export to JSON, `.DEC`, proxy sheets

**Supported Formats**:
- MTG Arena deck format (card name + quantity)
- Cockatrice `.DEC` format
- JSON (custom Deck schema)

## i18n: Multi-Language Support

**Files**:
- `src/plugins/i18n.ts` → i18next + react-i18next setup
- `src/locales/en.ts`, `es.ts`, `pt.ts` → Language resources

**Coverage**:
- Card search, deck validation, playtest UI, error messages
- Fully localized validation rules (Commander, Partner, "Friends Forever", etc.)

**Usage**:
```typescript
const { t, i18n } = useTranslation();
t('deck.validation.commanderMustBeLegendary'); // English
i18n.changeLanguage('es');                      // Switch to Spanish
```

## Key Files Reference

| File | Purpose | Lines |
|------|---------|-------|
| `src/main.tsx` | App entry point (web/Electron) | ~20 |
| `src/App.tsx` | Root React component, tab routing | ~195 |
| `src/store/useDeckStore.ts` | Global Zustand store | ~210 |
| `src/db/database.ts` | Dexie schema definition | ~30 |
| `src/hooks/useDeckManager.ts` | Composes the `hooks/deck/` slices | ~80 |
| `src/hooks/useCardSearch.ts` | Composes the `hooks/search/` slices | ~105 |
| `src/hooks/usePlaytestSimulator.ts` | Composes the `hooks/playtest/` slices | ~130 |
| `src/services/deckImportService.ts` | Parse deck formats | ~385 |
| `src/utils/deckValidator.ts` | Format legality rules | ~300 |
| `src/utils/symbolHelper.tsx` | Render mana symbols | ~95 |
| `src/components/deck/DeckManager.tsx` | Deck editor UI | ~480 |
| `src/components/playtest/PlaytestSimulator.tsx` | Playtest UI | ~210 |
| `src/components/card/VirtualizedCardGrid.tsx` | Windowed grid for the collection | ~180 |
| `src/services/profileBackup.ts` | Full profile export/restore | ~185 |
| `src/utils/searchQuery.ts` | Builds the Scryfall query from the filters | ~70 |
| `src/utils/deckDoctor.ts` | Consistency score and opening-hand goldfish | ~390 |
| `src/utils/playoutSimulation.ts` | Turn-by-turn Monte Carlo playout | ~250 |
| `src/utils/deckEntry.ts` | Per-copy identity (`instanceId`) and zone rules for deck cards | ~50 |

### Invariants worth knowing before editing

- **A deck entry is a copy, not a name.** Every card added to a deck gets its own
  `instanceId` (`utils/deckEntry.ts`), so four copies of one card can hold four different
  printings. Anything keying deck cards by `card.id` will merge copies that must stay apart.
  A row on screen is a printing *in a zone* (`isSameRow`): acting on `card.id` alone reaches
  the copies in the other zones. An unset zone is the main deck, read through `zoneOf`.
- **"Owned" means two things on purpose.** The collection counts *printings*; the search
  filter matches *cards* by `oracle_id`. Both are correct for their surface — the badge
  reconciles them rather than picking a winner.
- **`hasActiveFilters` is derived, never listed.** `searchQuery.ts` decides "are any filters
  set?" from the terms it just built, so a new filter field cannot be forgotten and silently
  fall back to the default query.
- **`useEscapeKey` reads its callback from a ref.** Its effect depends on `active` alone; a
  listener re-registering per render can be torn out of a live event dispatch (see
  `useEscapeKey.ts` for the full mechanism).
- **A `__tests__/` folder belongs to the directory above it.** Unit tests sit in
  `__tests__/` next to the module they cover (`src/utils/__tests__/deckDoctor.test.ts` for
  `src/utils/deckDoctor.ts`), which keeps a test travelling with its module through a
  refactor while leaving the directory listing code-only. `src/test/` is shared
  infrastructure (`setup.ts`, `factories.ts`), never a home for test cases. Relative imports
  inside a test therefore start one level up: `../deckDoctor`, `../../test/factories`.
- **A hook folder is one hook's insides, not a public API.** `hooks/deck/`,
  `hooks/playtest/`, `hooks/print/`, `hooks/search/` and `hooks/tokens/` hold the slices of a
  single orchestrating hook that keeps the folder's name (`useDeckManager`,
  `usePlaytestSimulator`, `useProxyPrint`, `useCardSearch`, `useDeckTokens`). Components
  import the orchestrator, never a slice: the split was made so the state stays in one place
  while the file stops being 600 lines. Importing a slice directly re-couples a component to
  an internal seam that is free to move.

## Hook Composition

Five hooks were long enough that reading them meant searching them, so each became a folder of
named slices behind an orchestrator with the original name and the original return value.

| Orchestrator | Folder | Slices |
|---|---|---|
| `useDeckManager` | `hooks/deck/` | export, records |
| `usePlaytestSimulator` | `hooks/playtest/` | zones, library, battlefield, card moves, mulligan, turn, life, log, history, face choice |
| `useDeckTokens` | `hooks/tokens/` | token analysis, token list, presets, search |
| `useCardSearch` | `hooks/search/` | paging, Scryfall emitters |
| `useProxyPrint` | `hooks/print/` | print routine |

What was pure calculation left React entirely and became testable without a renderer:
`utils/playtestBoard.ts`, `utils/cardPrints.ts`, `utils/proxyPrintLayout.ts`,
`utils/tokenCards.ts` and `utils/scryfallSearch.ts`. That last one also owns
`isBrowserOffline()`, the single definition of "the browser says there is no connection",
which used to be copied inline in six places, and `lookupErrorKey()`, the one rule for what a
failed import or token search says.

## Code Splitting

The app has no router, so chunks are cut at the two seams that actually matter:
the tab switch and the heavy modals.

| Chunk | Split at | Why |
|---|---|---|
| entry | — | React, i18n, Dexie, Scryfall SDK, and `CardSearch` (the landing tab) |
| `DeckManager` | `App.tsx` (`lazy`) | Only needed once the user opens the deck tab |
| `CollectionManager` | `App.tsx` (`lazy`) | Same, for the collection tab |
| `DeckStats` | `DeckPreview` / `DeckStatsModal` | Pulls in all of Recharts — by far the largest single dependency |
| `PlaytestSimulator` | `DeckPreviewOverlays` | Full-screen mode most sessions never enter |
| `DeckProxyPrint` | `DeckPreviewOverlays` | Print-only view |

`@tanstack/react-virtual` (~4 kB gzip) is imported only by `VirtualizedCardGrid` and by
`useWindowedRows` (the collection's List and Checklist), which only the collection uses — so it lands in the lazy collection chunk rather than the entry bundle.
Search and deck keep the plain `CardGrid`: Scryfall pages search at 175 results and decks top
out near 100, so neither has the problem nor pays for the fix.

`App.tsx` warms the two tab chunks on `requestIdleCallback` after boot, so the
split costs startup work without making the first tab switch wait on a download.

## Browser Persistence

Two separate stores, with different rules:

- **Dexie / IndexedDB** — the decks and collection themselves (see schema above).
- **localStorage** — UI preferences only, never deck data and never anything
  sensitive. Every key lives in `src/constants/storage.ts`, and every read and write goes
  through its `readStored` and `writeStored`: a browser may block storage, and one unguarded
  read used to put the whole app on its error screen.

The key *values* in that file are frozen: they are already in users' browsers, so
renaming one discards the preference it holds. `darkMode` and `visualEffects`
predate the `deckforge_` prefix and stay as-is for exactly that reason —
migrating them means reading the legacy key as a fallback, not editing a literal.

## Deployment

### **Electron (Desktop)**
- Built with `electron-builder`
- Targets: Windows (NSIS + zip), macOS (DMG + zip), Linux (AppImage + deb + zip)
- Build: `yarn build:win` / `yarn build:mac` / `yarn build:linux`
- Needs macOS 13 or later (Electron 44 dropped macOS 12)
- `dependencies` in `package.json` stays empty: Vite bundles the renderer, and `electron-builder`
  would copy every package listed there into `app.asar` again
- `electronFuses` locks the packaged binary: it does not run as plain Node, ignores `NODE_OPTIONS`
  and `--inspect`, and loads only an `app.asar` that passes the integrity check (Windows and macOS).
  Changing fuses breaks the macOS signature, and builds are not signed after it, so
  `resetAdHocDarwinSignature` signs the app again; without it Apple Silicon refuses to open it
- `grantFileProtocolExtraPrivileges` must stay on while the window loads `dist-vite` from `file://`
- The window keeps its size, place and maximized state through Electron's own
  `windowStatePersistence` (experimental), saved under the window's `name` in the profile's
  `Local State` file
- Nothing updates the app by itself. At each start `useAppUpdate` asks GitHub for the newest release;
  a newer one is announced once in a toast and stays in the settings menu as a link to the download page.
  The production CSP allows that one GitHub address, so moving the repository means changing it in
  `electron/index.ts` and in `constants/urls.ts`

### **Web (Browser)**
- Single-page app (SPA) served by Vite
- PWA support via vite-plugin-pwa
- Build: `yarn build:vite`

**Single Codebase**:
- Shares all hooks, components, and state
- Separate entry points: `src/main.tsx` (web/Electron), `electron/index.ts` (main process)
- No code duplication between targets

## Common Patterns

### **Optimistic Updates**
Components update UI immediately, then save in background:
```typescript
store.addCard(card);           // Instant UI update
// nothing else to call: the store subscriber schedules the autosave write
```

### **Error Boundaries**
`src/components/ui/ErrorBoundary.tsx` catches render errors and displays user-friendly fallback UI.
When a page's code did not arrive it offers a reload, since rendering again would reuse the failed import.

### **Hooks for Reuse**
Custom hooks encapsulate complex logic (Scryfall API, deck validation, playtest rules). Components remain simple and declarative.

### **Translations**
Every user-facing string is wrapped in `t()` for multi-language support.

## Further Reading

See `docs/CODEMAPS/`:
- `architecture.md` — System diagram and layer overview
- `frontend.md` — Component hierarchy and hook dependencies
