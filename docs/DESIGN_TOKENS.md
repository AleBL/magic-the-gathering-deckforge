# Design Tokens

Single source of truth for the visual system. All tokens live in the Tailwind v4
`@theme` block at [`src/style/variables.css`](../src/style/variables.css), so each
one automatically generates the matching utility class (`bg-primary`, `text-danger`,
`font-display`, `shadow-md`, `rounded-xl`, …). **Always reference a token, never a raw
shade** (`bg-blue-600` → `bg-primary`).

Dark mode uses the class strategy (`html.dark`, see
[`useDarkMode`](../src/hooks/useDarkMode.ts)). Colour tokens are **roles**: each one is
declared with its light value in `@theme` and redefined under `html.dark`, so a single
utility (`bg-surface-1`, `text-fg-muted`) re-themes itself. Components do not carry
`dark:` pairs for colour. The direction behind these values is in [DESIGN.md](../DESIGN.md).

`yarn style:check` counts raw palette classes and the other signals the design rules ban,
against ceilings in `scripts/style-baseline.json` that only go down.

---

## Color — neutral ramp

Every Tailwind grey family (`gray`, `slate`, `zinc`) resolves to one ramp, from cream parchment
(`50`) down to the felt's dark greens (`600` to `950`). Prefer the roles below;
the remap only keeps any leftover raw grey inside the palette.

| Shade | Value     |     | Shade | Value     |
| ----- | --------- | --- | ----- | --------- |
| `50`  | `#fffbf2` |     | `600` | `#46614f` |
| `100` | `#f3ead6` |     | `700` | `#33493d` |
| `200` | `#eae0c9` |     | `800` | `#25392f` |
| `300` | `#ddd0b4` |     | `900` | `#1b2c25` |
| `400` | `#b8a283` |     | `950` | `#12201b` |
| `500` | `#8a7458` |     |       |           |

## Color — surface and text roles

Light is cream parchment with oak-gall ink; dark is night slate, a neutral dark grey
with parchment ink. The light pages are a pale, only slightly yellow
cream; secondary and muted ink sit close to the primary, so small text keeps its contrast.

| Token                  | Utilities                               | Light     | Dark      | Usage                                                       |
| ---------------------- | --------------------------------------- | --------- | --------- | ----------------------------------------------------------- |
| `--color-surface-0`    | `bg-surface-0`                          | `#f3ead6` | `#15171a` | The book's page, the spread's left (contents) page          |
| `--color-surface-1`    | `bg-surface-1`                          | `#fffbf2` | `#1f2226` | Panels, modals, the spread's right page, open bookmark      |
| `--color-surface-2`    | `bg-surface-2`                          | `#eae0c9` | `#2c3036` | Raised: inputs, hover, inactive bookmark                    |
| `--color-surface-3`    | `bg-surface-3`                          | `#ddd0b4` | `#3b4048` | Pressed, inactive zone counts                               |
| `--color-fg`           | `text-fg`                               | `#1f160f` | `#f1ece0` | Primary text                                                |
| `--color-fg-secondary` | `text-fg-secondary`                     | `#3b2a18` | `#dcd6c8` | Secondary text, field labels, inactive bookmarks            |
| `--color-fg-muted`     | `text-fg-muted`                         | `#4a3624` | `#bdb8ab` | Meta, captions, icons (AA on every surface)                 |
| `--color-line`         | `border-line` `divide-line` `ring-line` | fg at 22% | fg at 13% | Hairlines                                                   |
| `--color-line-strong`  | `border-line-strong`                    | fg at 40% | fg at 30% | Rules inside a page, the zone row, dotted contents entries  |
| `--color-control`      | `border-control`                        | fg at 52% | fg at 42% | The edge of a button or a field, about 3:1 on every surface |

## Color — the felt desk

The desk the book lies on, a card table's green felt: the page container, the header and the
phone's bottom bar, in both themes, one shade deeper in dark. `--color-chrome-edge`, `--color-on-chrome`,
`--color-on-chrome-muted` and `--color-chrome-accent` do not switch with `html.dark`.

| Token                     | Utility                | Light     | Dark      | Usage                                                                                                  |
| ------------------------- | ---------------------- | --------- | --------- | ------------------------------------------------------------------------------------------------------ |
| `--color-chrome`          | `bg-chrome`            | `#1e3a2f` | `#18302a` | Desk: page container, header, bottom tab bar                                                           |
| `--color-chrome-edge`     | `border-chrome-edge`   | `#0e1f18` | `#0e1f18` | The bottom tab bar's top seam                                                                          |
| `--color-on-chrome`       | `text-on-chrome`       | `#f6ead2` | `#f6ead2` | Text and mark on the desk; focus ring on the desk; inactive tabs' fill at 7% (13% on hover)            |
| `--color-on-chrome-muted` | `text-on-chrome-muted` | `#dbc9a8` | `#dbc9a8` | Inactive book tabs and bottom tabs                                                                     |
| `--color-chrome-accent`   | `fill-chrome-accent`   | `#f2c75c` | `#f2c75c` | Bright gilt: the brand mark's flame, the current bottom tab, inactive tabs' edge, a card's stepper rim |

The desk's cloth is the reader's choice (`html[data-desk]`, `utils/deskColor.ts`): `green`, the values above, or
`blue`, `wine` and `graphite`, which set `--color-chrome` and `--color-chrome-edge` for both themes.

## Color — cover cloths

The boards of a deck's cover, chosen by its colour identity (`deckCloth`, `data-cloth`). Like the
desk they do not switch with `html.dark`; `--color-on-chrome` and `--color-chrome-accent` are
printed on them. Not utilities: `deck-art.css` reads the one in use as `--cloth`.

| Token               | Value     | Deck            |
| ------------------- | --------- | --------------- |
| `--cloth-white`     | `#6d5a33` | White           |
| `--cloth-blue`      | `#17405c` | Blue            |
| `--cloth-black`     | `#2c2433` | Black           |
| `--cloth-red`       | `#6a2114` | Red             |
| `--cloth-green`     | `#1d4a2e` | Green           |
| `--cloth-gold`      | `#5a4412` | Several colours |
| `--cloth-colorless` | `#3a3e42` | None            |

## Color — gilt and selection

| Token                                   | Utility                                     | Light                 | Dark                  | Usage                                                                                                                                                |
| --------------------------------------- | ------------------------------------------- | --------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--color-gilt`                          | `text-gilt` `bg-gilt` `border-gilt`         | `#6b4c0e`             | `#e8c56d`             | The book's tooling as ink: counts, card quantities, collection totals, icons                                                                         |
| `--color-gilt-line`                     | `border-gilt-line`                          | `#6b4c0e`             | `#7f7045`             | Frames, rules and outlines: the double frame (book and current tab), the spine, section rules, the format tag's border                               |
| `--color-gilt-fill` / `--color-on-gilt` | `bg-gilt-fill` `text-on-gilt`               | `#6b4c0e` / `#fffbf2` | `#6d5519` / `#fff1cc` | A count badge's ground and its figures                                                                                                               |
| `--color-select`                        | `border-select` `ring-select` `text-select` | `#2a7a72`             | `#6cc4b8`             | Sea green: the edge or ring of what is selected (filters, open zone and collection view, currency, tag filter, the open deck on the all-decks shelf) |
| `--color-select-soft`                   | `bg-select-soft`                            | sea green at 15%      | sea green at 18%      | The fill of what is selected                                                                                                                         |

## Color — action and state roles

| Token                                  | Light                 | Dark                  | Usage                                                                            |
| -------------------------------------- | --------------------- | --------------------- | -------------------------------------------------------------------------------- |
| `--color-primary` / `-hover`           | `#c8441f` / `#a83818` | `#c8441f` / `#d9552f` | Vermilion: the one primary action per screen (Edit, Save)                        |
| `--color-on-primary`                   | `#fff7e6`             | `#fff7e6`             | Text and icons on primary                                                        |
| `--color-accent`                       | `#9e3f13`             | `#ff8a57`             | Rubric: section names, links, content-tab rule, open bookmark and entry edge     |
| `--color-accent-soft`                  | rubric at 12%         | rubric at 15%         | Hovered contents entries, text selection, the command palette's cursor           |
| `--color-focus`                        | `#7d5a12`             | `#f2c75c`             | Keyboard focus ring in gilt (parchment on the desk, rubric in the profile panel) |
| `--color-secondary` / `-hover`         | `surface-2` / `-3`    | `surface-2` / `-3`    | Aliases of the raised and pressed surfaces                                       |
| `--color-success` / `-hover` / `-soft` | `#2f6b1f` / `#255617` | `#a6dc8f` / `#bce5aa` | Valid (format tag check), owned, positive change                                 |
| `--color-danger` / `-hover` / `-soft`  | `#a3231b` / `#861c16` | `#ffab9a` / `#ffc2b5` | Invalid (format tag cross), errors, destructive confirmation                     |
| `--color-warning` / `-hover` / `-soft` | `#7a4a08` / `#643d07` | `#efbf6c` / `#f3cc8a` | Editing, unsaved, missing cards, commander tags                                  |

As a solid ground (a button, a badge) a status takes its `-fill` (and `-fill-hover`), deep in both themes,
never the role itself, which is bright ink in dark:

| Token                             | Light                 | Dark                  | Text on it           |
| --------------------------------- | --------------------- | --------------------- | -------------------- |
| `--color-success-fill` / `-hover` | `#2f6b1f` / `#255617` | `#3a6d31` / `#467f3b` | `--color-on-success` |
| `--color-danger-fill` / `-hover`  | `#a3231b` / `#861c16` | `#a33a2b` / `#b84737` | `--color-on-danger`  |
| `--color-warning-fill` / `-hover` | `#7a4a08` / `#643d07` | `#85570f` / `#976618` | `--color-on-warning` |

`--color-on-success`, `--color-on-danger` and `--color-on-warning` are `#ffffff` in light and near-white
tints of their own colour in dark.

Blue, red, green, yellow and purple already mean mana, so the chrome never uses them as
brand colour; vermilion sits near red, so it only ever fills chrome (the primary button, the
add button on hover, a card's plus), never a pip, and the danger role stays a crimson with its own icon and
words. Status colours always travel with a label or an icon.

### Buttons

`.primary-button` (vermilion), `.secondary-button` (surface + hairline), `.ghost-button`
(text only), `.danger-button` and `.success-button` in [`buttons.css`](../src/style/buttons.css).
Hover is a colour step and press a small scale; no lift, glow or coloured shadow.

## Typography

| Token            | Utility        | Value                                                           | Usage                                                                       |
| ---------------- | -------------- | --------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `--font-sans`    | `font-sans`    | `'Alegreya Sans', ui-sans-serif, system-ui, …`                  | Body and interface (applied to `body`)                                      |
| `--font-display` | `font-display` | `'Cinzel Variable', ui-serif, Georgia, serif`                   | Section names, counts, card quantities, format tags, panel titles. Capitals |
| `--font-decor`   | `font-decor`   | `'Grimoire Figures', 'Cinzel Decorative', 'Cinzel Variable', …` | The wordmark and the open deck's title only                                 |
| `--font-book`    | `font-book`    | `'Alegreya Variable', ui-serif, Georgia, serif`                 | Deck names in the contents, card names in the list                          |

> The namespace is `--font-*` (Tailwind v4), **not** `--font-family-*` (v3).

> All four ship with the app (`@fontsource/alegreya-sans`, `@fontsource-variable/alegreya`,
> `@fontsource-variable/cinzel`, `@fontsource/cinzel-decorative`, imported in `src/main.tsx`).
> None is loaded from Google Fonts: offline, the app would fall back to system faces.

> `'Grimoire Figures'` (an `@font-face` in `src/index.css`) is Cinzel restricted to the digits
> by `unicode-range: U+0030-0039`. Listed first in `--font-decor`, it gives Cinzel Decorative
> titles lining digits, so "01" does not read as "OI".

### Type scale

Semantic size rungs on the Tailwind v4 `--text-*` namespace, each carrying a paired
line-height and letter-spacing. They **add to** (never replace) the built-in
`text-xs…text-9xl` scale.

| Token            | Utility        | Size       | Leading | Tracking  | Usage                       |
| ---------------- | -------------- | ---------- | ------- | --------- | --------------------------- |
| `--text-display` | `text-display` | `1.875rem` | `1.15`  | `-0.02em` | Hero/section display titles |
| `--text-heading` | `text-heading` | `1.25rem`  | `1.3`   | `-0.01em` | Modal/panel titles          |
| `--text-body`    | `text-body`    | `1rem`     | `1.6`   | —         | Long-form body copy         |
| `--text-caption` | `text-caption` | `0.875rem` | `1.4`   | `0.02em`  | Meta, labels, captions      |

**Window size.** The root font size is 100%, 106.25% from 1536px, 112.5% from 1800px and 125% from 2300px
(`src/index.css`), so everything in `rem` grows with the window.

**Text size** (settings menu, `utils/textSize.ts`) sets `html[data-text]` and with it `--text-k`: `sm` 0.9,
`md` 1, `lg` 1.125, `xl` 1.25, `2xl` 1.4 (1.3 on a phone, 1.25 below 360px). The steps above are multiplied by
it. A size of your own is written `text-[length:calc(1.125rem*var(--text-k))]`; a bare `text-[18px]`
would stay behind both.

Alegreya Sans is used at 400 and 500 for text. The display faces are set at 700 by one rule in
`components.css` (the "Grimório" section), the only weight above 600 in the app
(`heavyWeights: 1` in `scripts/style-baseline.json`). The open deck's title is 24px, 32px from
`lg`; section names 18px; counts 20px; the wordmark 21px; the collection's totals 22px; panel
titles 17px; format tags 14px at 600. Tab labels are Alegreya Sans 15px (the current tab
semibold), field labels (`.form-label`) 16px at 500, and 14px (`text-xs`) is the floor for any
interface text. Capitals come from Cinzel's letterforms, lightly tracked (0.03-0.05em), never
from `text-transform`; interface labels are sentence case and capitals elsewhere appear only
where the game's own data uses them (set and language codes), `uppercase: 4`.

> `body` sets `font-feature-settings: 'lnum' 1`, so every figure stands on the line (Alegreya
> Sans draws old-style figures, where a 0 reads as an o), and `tabular-nums` still adds on.
> Every element in a book face (Cinzel, Cinzel Decorative, Alegreya) also sets
> `lining-nums tabular-nums`.

### Icons

The app's own drawings, from [`src/components/icons`](../src/components/icons/index.tsx); Lucide
(`react-icons/lu`) only for strokes that are no object: plain arrows, chevrons, the cross, + and −, the check.
An `EmptyState` takes an `<Engraving name="…" />`, drawn for its 96px.
Icons take the colour of their text role and size with the surrounding `text-*` class; an action in a menu (`role="menuitem"`, `.page-menu-item`) has its
icon at 1.375em. `--glyph-gilt`
(`#d19a2a`, `#f2c75c` in dark and on the desk) is a drawing's gold part and a type seal's disc;
`--glyph-ink` (`#2a1c10`) is what stands on that gold. Mana symbols (Scryfall SVGs via
`getSymbolUrl` / `parseTextWithSymbols`) are the only coloured iconography. Icon suggestions
for the world are in [IDENTITY_ROADMAP.md](IDENTITY_ROADMAP.md).

## World classes

The world's components are classes in [`components.css`](../src/style/components.css) (the
"Grimório" section), [`buttons.css`](../src/style/buttons.css) and
[`layout.css`](../src/style/layout.css). They take every colour from the roles above.

| Class                                                                      | Usage                                                                                                                                                           |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.page-container` / `.header-container`                                    | The felt desk and the header lying on it                                                                                                                        |
| `.main-content`                                                            | The book: from `sm`, a page in a 4px double gilt frame, 8px corners, lifted off the desk                                                                        |
| `.tab-button` / `-active`                                                  | The book's tabs (from `sm`), standing on the header's bottom edge; the current one is the page in the double gilt frame                                         |
| `.bottom-tab-bar` / `-button-active`                                       | The phone's bottom bar on the desk; the current tab in bright gilt                                                                                              |
| `.book-spread`                                                             | The deck manager from `lg`: left page `surface-0`, 2px gilt spine, right page `surface-1`; ruled contents entries and page notes                                |
| `.deck-list-pinned`                                                        | The contents' name, search and tag filter, pinned from `lg`                                                                                                     |
| `.deck-box-entry`                                                          | A contents entry; from `lg` in the spread, 92px with the deck's cover as a band behind its right 60% (`.art-fade-right`)                                        |
| `.deck-box-cover`                                                          | An entry of the all-decks shelf: the 4:3 cover, the name and format under it; the open one with a 2px sea-green edge                                            |
| `.filter-count`                                                            | How many filters are set, on the advanced filters button: a 22px gilt count                                                                                     |
| `.card-print-caption`                                                      | A search result's set and rarity (14px, muted) and its price (gilt Cinzel 14px), between the card and its Add                                                   |
| `.search-start` / `.search-start-chip`                                     | An empty search's starting points: 40px chips in Alegreya with a gilt edge and icon, one sideways-scrolling row on a phone                                      |
| `.deck-stack-board` / `.deck-stack-column` / `.deck-pile-card`             | The table view: a pile per group, each card overlapping the one above to its name strip, rising on hover or focus                                               |
| `.deck-pile-count`                                                         | A card's copies in a pile: a gilt Cinzel figure in the gutter beside its name strip                                                                             |
| `.panel-header-editing` / `.deck-edit-name` / `-meta`                      | The edited deck's header: name and Done, then format, size, save state and actions                                                                              |
| `.deck-title`                                                              | The open deck's title in `--font-decor`, 24px / 32px from `lg`                                                                                                  |
| `.deck-group-heading` / `.section-label` / `.section-count`                | A section: rubric Cinzel name, gilt rule at 55%, gilt count                                                                                                     |
| `.deck-card-name` / `.deck-card-qty`                                       | Card names in Alegreya; quantities in gilt Cinzel                                                                                                               |
| `.zone-divider` / `-active` / `-count`                                     | Deck zones as bookmarks; the open one `surface-1` with a rubric outline and a gilt count                                                                        |
| `.format-chip` / `-pass` / `-fail` / `-large`                              | Format tag: Cinzel, 4px corners, gilt border at 50%; large adds a status fill and border                                                                        |
| `.rule-heading`                                                            | Minor heading: rubric Cinzel 16px with a gilt rule; the card sheet's sections, the filters' groups, the game log                                                |
| `.card-facts`                                                              | The card sheet's facts as ruled entries on dotted lines                                                                                                         |
| `.legality-stamp` / `-legal` / `-not-legal` / `-banned` / `-restricted`    | A format's legality as a stamped tag; legal ones in a 1.5px gilt frame on a gilt tint                                                                           |
| `.playtest-fan-slot`                                                       | One card of the playtest hand in the fan, turned and dropped by `--fan-offset`                                                                                  |
| `.deck-content-tab` / `-active`                                            | Folder tabs on a 2px gilt rule; the current one is page-coloured and opens into the page                                                                        |
| `.theme-swatches` / `.theme-swatch` / `-page-light` / `-page-dark`         | Light and Dark as two small pages in the menu                                                                                                                   |
| `.deck-opening` / `-recent` / `-start`                                     | The opening page with no deck open: recent decks as covers, the ways to start as ruled entries                                                                  |
| `.deck-list-heading`                                                       | The contents page's name with New and the import menu beside it, or under it where its longest word does not fit                                                |
| `.collection-highlights` / `.collection-worth` / `-jewels`                 | The collection's band: totals over the worth by rarity, and the most valuable cards beside them                                                                 |
| `.worth-bar` / `.worth-key`                                                | The worth of every copy by rarity as one bar, and its key in words                                                                                              |
| `.english-name`                                                            | A card's English name in small muted ink under its printed one                                                                                                  |
| `.checklist-rows` / `-name` / `-set`                                       | The checklist's columns, wide enough for a whole name and its edition                                                                                           |
| `.doctor-verdict`                                                          | The analysis's opening: the score's ring beside the urgent fixes or the score's word                                                                            |
| `.deck-spine-tab` / `-folded`                                              | The tab on the spine that folds the contents page away                                                                                                          |
| `.deck-curve-strip`                                                        | The editor's mana curve in gilt bars and its counts, above the list                                                                                             |
| `.deck-edit-left-row`                                                      | The editor's left page switch (Search cards or Analysis) with Suggestions at its end                                                                            |
| `.analysis-chapters` / `.analysis-chapter` / `-select`                     | The analysis's chapters as a segmented row, the open one in the sea-green tint; a chooser on a phone                                                            |
| `select` (`select.css`)                                                    | Every dropdown, closed and open (`::picker(select)`); `data-pick` (sort, format, edition, deck) draws what it chooses before the name                           |
| `.close-button` / `.icon-button` (`controls.css`)                          | The way out of a window, and any button that is only a sign: 36px, 44px on a phone                                                                              |
| `.stepper` (`-large`, `-wide`), `.step-coin`                               | Fewer, the count, more: one plate, minus on the left                                                                                                            |
| `.card-tools` (`-small`, `-column`)                                        | The tools over a card under the pointer, on one plate                                                                                                           |
| `.deck-header-panels` (`DeckHeaderArt`)                                    | The commanders, or the cover, across a header from 1800px                                                                                                       |
| `.card-detail-lying` / `.card-detail-turned`                               | A split card's sheet, wider, with the picture lying beside the text; the picture's own column                                                                   |
| `.print-row` / `.print-art`                                                | One printing in the card sheet's list: art, set, code and price                                                                                                 |
| `.segmented` / `-mark` / `-option`                                         | One choice of a few (card size, deck view, editor left page, currency); one sea-green mark slides to the chosen option                                          |
| `.switch` / `-thumb`                                                       | On or off at the end of a menu row (visual effects); sea green when on                                                                                          |
| `.card-add-button` / `.card-add-plus`                                      | A search result's Add: a quiet page button with a vermilion plus, vermilion on hover                                                                            |
| `.finish-editing-button`                                                   | The editor's Done: a page button edged in 1.5px gilt                                                                                                            |
| `.deck-frontispiece` / `.deck-header-plate`                                | The open deck's commander or first creature beside its title, from `sm`, gone when the header is pinned                                                         |
| `.binder-leaf` / `-pockets` / `-pocket` / `-pocket-card` / `-pocket-count` | The binder: parchment leaves of ruled pockets sized to the window, two meeting at the rings from 900px, the count in gilt                                       |
| `.set-entry` / `-head`                                                     | An edition in the by-set view: a dotted-ruled entry, no box                                                                                                     |
| `.life-counter` / `.life-player` / `-name` / `.life-total` / `.life-sign`  | The life counter on the felt: parchment plaques in a double gilt rule, the total in gilt, round − and +; two by two on a phone with three or four (`data-many`) |
| `.life-figure` / `.life-delta`                                             | A life total that nudges with each change and shows the run's sum beside it                                                                                     |
| `.state-note` / `-title` / `-rule` / `-line` / `-actions`                  | An empty or failed page: Cinzel title, short gilt rule, one line, the ways on                                                                                   |
| `.page-skeleton` / `-title` / `-line`                                      | A page still loading: its title block and ruled lines, after 200ms                                                                                              |
| `.editing-banner`                                                          | The search page's first line: the deck the results go into; `-open` tints it while one is edited                                                                |
| `.offline-seal`                                                            | Offline: a small seal on the felt beside the gear                                                                                                               |
| `.palette-cursor`                                                          | The command palette's keyboard cursor: parchment raised on a gilt thread                                                                                        |
| `.doctor-why`                                                              | The Deck Doctor's one-line "Why?" under each score                                                                                                              |
| `.search-add-target` / `-deck`                                             | Where Add puts a card, on a sea-green chip that switches deck                                                                                                   |
| `.search-syntax` / `-panel` / `-row`                                       | The search's help mark and its clickable Scryfall terms                                                                                                         |
| `.card-actions-row` / `.card-add-stepper` / `.card-wish`                   | A result's row about the open deck: Add, or its sea-green "− N in deck +", and the wishlist bookmark                                                            |
| `.search-fallback` / `.backup-reminder`                                    | One line over the page: Scryfall did not answer (strong hairline), time for a backup (gilt edge)                                                                |
| `.panel-header[data-compact]`                                              | An open deck's header on one line, over its analysis and its notes                                                                                              |
| `.deck-notes-page`                                                         | A deck's notes as a page to write on, in Alegreya 18px                                                                                                          |
| `.playtest-pile` / `-card` / `-label` / `-count`                           | The playtest's piles; on a phone, three buttons on one line                                                                                                     |
| `.print-language-pick`                                                     | The one language the card sheet's printings are listed in                                                                                                       |
| `.deck-row-stepper`                                                        | A deck row's copies, "− N +" in one bordered control                                                                                                            |
| `.format-choice` / `-name` / `-rule`                                       | A new deck's formats as a ruled radio list, each with its rule                                                                                                  |
| `.legality-lines` / `.legality-line`                                       | Legality as lines: legal, restricted, banned, not legal                                                                                                         |
| `.collection-card-caption` / `-name`                                       | A collection card's name and printing under it                                                                                                                  |
| `.quick-add-examples` / `.quick-add-log`                                   | The quick add's example chips and this session's adds with Undo                                                                                                 |
| `.set-completion` / `.set-missing-link`                                    | How much of a set is owned, as a gilt rule, and the link to its missing cards                                                                                   |
| `.collection-list-stepper`                                                 | A list row's copies, changed in place                                                                                                                           |
| `.playtest-actions-sheet` / `.playtest-action`                             | The playtest's named tools in a sheet on a phone                                                                                                                |
| `.playtest-count`                                                          | The phone playtest's counts in gilt                                                                                                                             |
| `.owned-seal`                                                              | The copies owned on a phone, a small gilt-edged seal on the art                                                                                                 |
| `.deck-row` / `.deck-row-end`                                              | `--row-paper`, the ground a row's cost and buttons stand on; the art fades into it                                                                              |
| `.deck-zone-slot`                                                          | A deck's zones at the end of its content tabs, as quiet pills                                                                                                   |
| `.collection-rows` / `.collection-row`                                     | The checklist and the by-set entries in columns of at least 26rem                                                                                               |
| `.battlefield-lanes` / `-lane` / `-card`                                   | The playtest's table; `--card-w` from its height, its rows and the cards across                                                                                 |
| `.advice-list` / `.advice-link`                                            | What to do now: advice, reason and the chapter where it is done                                                                                                 |
| `.card-steps`                                                              | Previous and next card in a card's sheet                                                                                                                        |
| `.modal-title`                                                             | Every window's title: Cinzel 20px, its icon in gilt                                                                                                             |
| `.skip-link`                                                               | The first Tab stop, from the header to the page; in the search, also from the tools to the cards                                                                |

## Radius

| Token           | Utility        | Value      |
| --------------- | -------------- | ---------- |
| `--radius-sm`   | `rounded-sm`   | `0.25rem`  |
| `--radius-md`   | `rounded-md`   | `0.375rem` |
| `--radius-lg`   | `rounded-lg`   | `0.5rem`   |
| `--radius-xl`   | `rounded-xl`   | `0.75rem`  |
| `--radius-2xl`  | `rounded-2xl`  | `1rem`     |
| `--radius-3xl`  | `rounded-3xl`  | `1.5rem`   |
| `--radius-full` | `rounded-full` | `9999px`   |

## Elevation / Shadow

Layered elevations: each rung stacks a tight contact shadow with a softer ambient spread,
tinted with the ramp's ink (`39 28 21`). Dark mode leans on surface steps and hairlines;
shadows there are for things that float. These override Tailwind's built-in `shadow-*`.
The book itself lifts off the desk with its own shadow in `layout.css`
(`0 20px 48px -20px rgb(0 0 0 / 0.75)`, from `sm`).

| Token           | Utility       | Intent                            |
| --------------- | ------------- | --------------------------------- |
| `--shadow-xs`   | `shadow-xs`   | Hairline lift (chips, inputs)     |
| `--shadow-sm`   | `shadow-sm`   | Resting cards, list items         |
| `--shadow-base` | `shadow-base` | Default surface elevation         |
| `--shadow-md`   | `shadow-md`   | Buttons, raised cards, hover lift |
| `--shadow-lg`   | `shadow-lg`   | Popovers, dropdowns               |
| `--shadow-xl`   | `shadow-xl`   | Floating panels, sidebars         |
| `--shadow-2xl`  | `shadow-2xl`  | Modals, full-screen overlays      |

## Spacing

8px-based scale. Named `--space-*` (not `--spacing-*`, which would override Tailwind's
built-in size scale and break `max-w-sm`/`max-w-lg`).

| Token        | Value     |     | Token         | Value    |
| ------------ | --------- | --- | ------------- | -------- |
| `--space-xs` | `0.25rem` |     | `--space-lg`  | `1.5rem` |
| `--space-sm` | `0.5rem`  |     | `--space-xl`  | `2rem`   |
| `--space-md` | `1rem`    |     | `--space-2xl` | `3rem`   |

## Motion

One curve everywhere, `cubic-bezier(0.22, 1, 0.36, 1)`: it is `--ease-out`, the default for
every Tailwind `transition-*` utility (`--default-transition-timing-function`) and the curve
of the tokens below. Transitions name what they animate (`transition-colors`,
`transition-[transform,opacity]`, or plain `transition`, which leaves layout properties
alone); `transition-all` is not used. Looping animation is kept for loading skeletons only.
Hover is a colour step (the inactive book tabs brighten over 150ms); hover moves at most 2px
and never scales, and everything decorative checks `motionEnabled`
(the effects toggle folded with `prefers-reduced-motion`).

| Token               | Value   | Use                   |
| ------------------- | ------- | --------------------- |
| `--transition-fast` | `150ms` | Hover, press, toggles |
| `--transition-base` | `220ms` | Menus, popovers       |
| `--transition-slow` | `400ms` | Entrances, sheets     |

Named motions (round 14), in [`motion-effects.css`](../src/style/motion-effects.css) unless
noted, each off under `html[data-visual-effects='off']` and with reduced motion:

| Class                                                | Motion                                                                   |
| ---------------------------------------------------- | ------------------------------------------------------------------------ |
| `.view-turn-forward` / `.view-turn-back`             | A tab's page comes in 12px from its side (240ms)                         |
| `.tab-button-active`                                 | The tab turned to rises 5px (220ms)                                      |
| `.deck-group-heading::after`, `.rule-heading::after` | The gilt rule draws out from the name (320ms)                            |
| `.motion-row-entering`                               | A card added: its row opens (200ms) under a fading sea-green tint (1.4s) |
| `.count-roll`                                        | A changed count rolls to its number                                      |
| `.life-nudge-up` / `-down` / `.life-delta`           | Life nudges 3px; the run's sum shows for 1.5s                            |
| `.segmented-mark` (`components.css`)                 | The selection slides (200ms)                                             |
| `.deck-content-tab-mark` / `.zone-divider-mark`      | The same slide for tabs and zones (220ms, `useSlidingMark`)              |
| `menuUnroll` (`.app-menu`, `.deck-menu`)             | A menu unrolls from its button (180ms)                                   |
| `checkDraw` (`.check-drawn`)                         | The check beside "Saved" is drawn (320ms)                                |
| `gemTurn` (`.rarity-gem`)                            | The gem of the chosen rarity turns once (420ms)                          |
| `tip-in` (`.tip`)                                    | A button's name comes up from it (140ms)                                 |
| `.validity-stamp`                                    | A deck turning legal: the check pressed on (380ms)                       |
| `leafLift` / `leafLand` (`data-travel="leaf-*"`)     | A binder leaf lifts and lands on the rings (220ms + 220ms)               |
| `::view-transition-group(card-sheet)`                | The clicked card grows into its sheet (300ms)                            |
| `::view-transition-group(deck-cover)` (`growCover`)  | The clicked cover grows into the open deck's header (560ms)              |
| `themeReveal` (`revealFrom`)                         | The new theme spreads in a circle from its switch (620ms)                |
| `dealCard`                                           | A sample hand dealt card by card (240ms, 45ms apart)                     |
| `.flying-card` (`utils/flyToDeck.ts`)                | An added card flies to "Adding to" (380ms)                               |
| `.turn-ribbon`                                       | A new turn's name crosses the playtest on a ribbon (1.3s)                |
| `.playtest-hand-offered` (`dealToHand`)              | The playtest's opening hand is dealt (340ms each)                        |
| `.card-arrives` (`settlingPicture.ts`)               | A result settles as its picture arrives (320ms)                          |
| `.deck-book`                                         | A deck's board turns 26° on its spine under the pointer                  |
| `.deck-header-art img` (`artDrift`)                  | The open deck's art drifts as the page scrolls                           |
| `.set-entry-text .set-completion` (`setFill`)        | An edition's rule draws to its share (620ms)                             |
| `shelveCover` (`data-travel="shelve"`)               | The open deck's page folds into its book in the list (720ms)             |
| `.cover-air` (`moteRise`, `airRain`, `airFall`)      | Embers, rain, leaves, feathers or lights over the cover, in a loop       |
| `.shuffle-show` (`shuffleShow`)                      | The deck is shuffled in the middle of the table (1.7s)                   |
| `travelDraw` (`data-travel="draw"`)                  | A drawn card turns over on its way to the hand (640ms)                   |
| `.life-wash` / `.life-drama` (`LifeDrama`)           | A plaque's wash (520ms), its words (1.8s), the sash of who is out        |
| `.match-seal[data-new]` (`sealPress`)                | The game just logged is pressed onto the row (420ms)                     |
| `useChartMotion` (`chartTheme.ts`)                   | Every chart draws at once (400ms)                                        |
| `.holo-foil`                                         | A parchment-white band of light follows the pointer on a rare's sheet    |
| `::view-transition-group(*)` (`utils/travel.ts`)     | A playtest card slides from where it was to where it lands (260ms)       |

## Data visualization (charts)

Recharts-based panels (`src/components/stats/*Panel.tsx`) share one visual system,
defined in [`src/components/stats/chartTheme.ts`](../src/components/stats/chartTheme.ts)
and [`ChartPrimitives.tsx`](../src/components/stats/ChartPrimitives.tsx). Colors are
runtime CSS custom properties (`--chart-*`, defined in `variables.css` under `:root`
and `html.dark`, **not** inside `@theme`) referenced as `var(--chart-*)` strings —
SVG `fill`/`stroke` presentation attributes resolve custom properties live, so every
chart re-themes with the dark-mode toggle automatically, no JS branching needed.
Palette derived from the dataviz skill's reference instance; run
`validate_palette.js` again before changing any hue.

| Token group                                       | Purpose                                                                                                                              |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `--chart-surface` / `--chart-grid`                | Chart chrome (frame bg, bar tracks and hover band)                                                                                   |
| `--chart-text-primary` / `-muted`                 | Tick labels, tooltip/legend ink                                                                                                      |
| `--chart-sequential-1..4`                         | Neutral parchment-and-ink ramp, low→high magnitude (`ManaCurvePanel`, `TypesBreakdownPanel`, `DeckDoctorPanel`)                      |
| `--chart-status-good/-warning/-serious/-critical` | Reserved status meaning (the odds in `DeckDoctorPanel`) — never reused as a generic series                                           |
| `--chart-mana-w/-u/-b/-r/-g/-c`                   | Fixed MTG mana-color identity, always paired with the mana-symbol icon (`parseTextWithSymbols`) so identity never rests on hue alone |

**Mana-color mapping** (`MANA_CHART_COLOR` in `chartTheme.ts`): six fixed hues with their own
values per theme (round 17), checked with `validate_palette.js` for the pairs that sit side by side
in Magic's colour-wheel order. The closest pair under simulated colour blindness is ΔE 10.6 in
light and 9.3 in dark (8 is the floor); under tritanopia light falls to 4.8, so the symbol beside
each colour is never optional. C (colorless) is the muted grey, outside the hue set.

Every bar carries its value at its end (`CHART_VALUE_STYLE`): a tooltip needs a pointer.

Shared chrome primitives (`ChartFrame`, `ChartTooltip`, `ChartLegend`,
`ChartSkeleton`, `useChartReady`) give every panel the same radius (`rounded-xl`),
border/surface treatment, tabular-numeral tooltip typography, and a loading skeleton
for the one real async boundary Recharts has (`ResponsiveContainer`'s first
measured-layout frame) — deck statistics themselves are computed synchronously, so
this is not a data-fetch spinner.

## Z-index

Named stacking layers — always reference a token, never a raw number.

| Token                         | Value   | Layer                                                                                                                                                            |
| ----------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--z-base`                    | `0`     | Normal document flow                                                                                                                                             |
| `--z-raised`                  | `10`    | Card hover lifts, active list items                                                                                                                              |
| `--z-sticky` / `--z-backdrop` | `100`   | Sticky header / click-outside backdrop                                                                                                                           |
| `--z-dropdown`                | `110`   | Dropdowns, tooltips, context menus                                                                                                                               |
| `--z-modal`                   | `200`   | Profile menu, side panels                                                                                                                                        |
| `--z-overlay`                 | `250`   | Modal overlays (dim background)                                                                                                                                  |
| `--z-dialog`                  | `300`   | Alert/confirm dialogs                                                                                                                                            |
| `--z-toast`                   | `400`   | Toast notifications                                                                                                                                              |
| `--z-header`                  | `150`   | Sticky app header — above page content and dropdowns, but **below** `--z-overlay` so modal backdrops dim it. Its own dropdowns stack inside the header's context |
| `--z-preview`                 | `9999`  | Floating card preview                                                                                                                                            |
| `--z-playtest`                | `99999` | Fullscreen playtest overlay (own stacking context)                                                                                                               |
| `--z-playtest-dialog`         | `3000`  | Prompts / pile explorer inside playtest                                                                                                                          |
| `--z-playtest-menu`           | `3100`  | Context menus inside playtest                                                                                                                                    |
