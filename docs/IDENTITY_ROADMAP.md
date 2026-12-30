# Identity roadmap: icons and future themes

Suggestions for later versions of the Grimório identity ([DESIGN.md](../DESIGN.md)). Nothing
here ships yet; each item names what it would change and the check it has to pass.

## Icons

Today every icon is Lucide, through `react-icons/lu`: one stroke weight, rounded caps, drawn
on a 24px grid. That stays the base. Standard controls (search, close, chevrons, plus and
minus, trash, undo) keep the shapes people already know. The suggestions below give the
world's own jobs the book's own objects, all from the same Lucide set so stroke and weight
never mix.

| Job                  | Today                        | Suggested        | Why                                                                                   |
| -------------------- | ---------------------------- | ---------------- | ------------------------------------------------------------------------------------- |
| My decks (tab)       | `LuLayers`                   | `LuBookOpen`     | Your decks are the open book.                                                         |
| Collection (tab)     | `LuPackageOpen`              | `LuLibraryBig`   | The collection is the library the decks are drawn from.                               |
| Search (tab)         | `LuSearch`                   | `LuSearch`       | Already right; searching stays the familiar magnifier.                                |
| Format verdict (tag) | `LuCheck` / `LuX` in the tag | `LuScrollText`   | In Deck Doctor's summary, where the verdict is explained, the rules read as a scroll. |
| Deck notes tab       | `LuPencil`                   | `LuFeather`      | Notes written with a quill in the margin; a pencil also means "rename".               |
| Version history      | `LuHistory`                  | `LuScroll`       | The deck's record of changes, kept like a chronicle.                                  |
| Wishlist             | `LuHeart`                    | `LuBookMarked`   | A page you mark to come back to.                                                      |
| Prices               | `LuDollarSign`               | `LuCoins`        | Coin for the cards you still need; it works for USD, EUR and TIX alike.               |
| Deck Doctor          | `LuStethoscope`              | `LuFlaskConical` | The alchemist's flask: the deck tested and refined.                                   |
| Playtest             | `LuDices`                    | `LuDices`        | Already right.                                                                        |
| Life counter         | `LuSwords`                   | `LuSwords`       | Already right; swords stay for the table.                                             |

Rules that hold for any new icon:

- **No mana colours.** Icons take the text roles, gilt or vermilion, never W/U/B/R/G hues;
  mana symbols stay the only coloured iconography.
- **Stroke for actions, fill only for the brand.** The gilt ribbon in the mark is the one
  filled glyph.
- **A label travels with it.** An icon that changes meaning (an open book for "My decks")
  keeps its text label until people have learned it, and always keeps its accessible name.
- **Ornaments are not icons.** The gilt rules, the double frame and the book's tabs are drawn
  in CSS; they never shrink into a pictogram.
- **App icon.** `resources/icon.svg` draws the open grimoire in parchment with its gilt ribbon on
  the felt desk (`#1e3a2f`), so the installed app matches the header.

## Future themes

Every theme is a set of values for the same roles (`surface-*`, `fg*`, `line*`, `chrome*`,
`gilt`, `select*`, `accent`, status colours), switched by an attribute on `<html>` the way
`html.dark` works today. Components never change. Every theme has to:

- pass `e2e/contrast.spec.ts` (the spec would loop over themes instead of light and dark);
- leave the mana colours alone, in the chrome and in charts;
- keep the format tag's pass and fail marks readable on its pages;
- come with a capture set from `yarn test:e2e:visual`.

The theme control in the profile menu (two named options today) grows into a short list once
there are more than two, with "Match system" as the first entry.

| Theme                          | Desk and pages                                                           | Who it is for                                                                       |
| ------------------------------ | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| **Parchment** (current light)  | Green felt desk, cream pages, gilt, vermilion and sea green              | Daylight, the default for light systems.                                            |
| **Night slate** (current dark) | Green felt desk, neutral slate pages, quiet gilt                         | Evening sessions, the default for dark systems.                                     |
| **Candlelight**                | Green felt desk, candle-lit brown pages (the dark theme before round 10) | Those who liked the warm parchment at night.                                        |
| **Graphite / Night**           | Near-neutral graphite or near-black pages (round 10, options E1 and E4)  | Players who want the darkest, most neutral dark mode.                               |
| **Leather desk**               | The dark leather desk and the hanging ribbons of round 7                 | Those who preferred the round-7 Grimório before the felt and the tabs.              |
| **Illuminated**                | Pages with a coloured frame and illuminated initials                     | Players who want even more ornament (the round-6 "Manuscrito iluminado" variation). |
| **Rulebook**                   | Colour-coded chapter bands and thumb tabs on bright pages                | Players who want a board-game rulebook's energy (the round-6 "Livro moderno").      |
| **High contrast**              | Black desk, white pages, 2px rules, no ornament                          | Low vision and bright sunlight at the table; aims for WCAG AAA on text.             |
| **Caixa de deck**              | Petrol band, divider tabs, white labels                                  | The second staging round, kept as an option for those who preferred it.             |
| **Forge** / **Binder**         | Steel and leather with bronze / cream paper with serif titles            | The first staging round and the 0.11 release look, kept as options.                 |

## Screen ideas

- **Search results on a playmat** (round 8, option S3). The result cards lying on a dark felt
  mat inside the page while the search tools stay on the parchment, for a table's atmosphere.
  The user liked the idea but found the mat too dark against the light theme; a later version
  could try a lighter or tinted mat, only a frame around the grid, or the mat in the dark
  theme only.
- **Advanced filters as a side panel** (round 9, option F4). The filters always in view in a
  column to the left of the results instead of behind a button, already laid out in the named
  groups and one-click choices that shipped. The user liked it but was unsure it would sit well
  with those two changes; it costs a column of cards at 1440px (six to five), so a later version
  could open it only from `xl`, or let it fold away.
- **Playtest on the felt** (round 9, option P1). The table in the desk's green felt with the zones
  drawn in thin gilt lines. Passed over for the printed playmat on parchment, which keeps the
  light theme light; it could return as the dark theme's table.
- **Collection marks on the card** (round 9, options A2 and A4). Either labelled parchment pills
  ("+ Owned", "Want") over the art, or only the state over the art (a gilt seal with the count in
  the corner, a sea-green ribbon for the wishlist) with the controls on hover. Passed over for the
  row under the card, which leaves the art clear.
- **Open deck and analysis, round 10.** Passed over for now: the format and missing-cards notes side
  by side (O4), a sticky index of the analysis's sections (A4), and large shortcut tiles for the
  life counter and backup at the top of the menu (M4). The other marks drawn for the icon (a fan of
  cards, a "DF" seal, a card and quill, a book with a card as bookmark) are in
  `.impeccable/review/tweaks4/`.
- **Saved decks and the collection, round 11.** Passed over for now: the contents page with a
  large cover above each deck's name (L2: the most art, but two and a half decks on screen
  instead of six), a wider contents page with a 104×76 thumbnail (L3), and the all-decks dialog
  as two columns of art bands (V2). Captures in `.impeccable/review/tweaks5/`.
- **Editor, search and table, round 12.** Passed over for now: the edited deck's name in the
  editor's top bar beside Done (E2), the view and export actions as icons only (E3), the search
  results as a list with a Grade / List switch (S3), and for the table view either dropping it
  for the grid (M2) or three fixed groups, on the field / spells / lands (M3). Captures in
  `.impeccable/review/tweaks6/`.
- **Whole-app plan, round 13.** Passed over for now: the search tools folding into one line
  while the results scroll (S2), and one language rule for card names, either the app's language
  with English in the details or English everywhere (L1). Captures and the critique (24/40) in
  `.impeccable/review/tweaks7/`. Left as built rather than as proposed: the checklist lists the
  owned printings with an owned tick first, and a set's missing cards are reached from the
  by-set view's "see the missing" search instead of being listed inside the checklist; the list
  has no finish column, since the collection does not record foils.
- **Whole-app plan, round 14.** Left for later, by choice of the medium motion level: cards
  travelling between zones in the playtest (draw, play, shuffle, mulligan) and the card sheet
  growing out of the card clicked (M4, M6). Not built from the catalogue: the zone bookmarks
  and tabs sliding their selection like the segmented controls. Critique (25/40),
  captures and the comparison page in `.impeccable/review/round14/` and `.impeccable/review/tweaks8/`.
- **Whole-app plan, round 15.** Left for later: a "Text size" setting (5S), which still breaks
  parts of the layout. Passed over: the sample hand on one row of smaller cards (7A), and the
  search's one-row tools at every width (8A), kept under 1280px and in the editor. Captures and
  the comparison page in `.impeccable/review/tweaks9/`.
- **Whole-app plan, round 16.** Passed over: the editor's header with its top bar kept (6A). Left
  for later: the four life totals of a Commander table in sight at once on a phone, which the
  scrolling plaques do not give. Captures and the comparison page in
  `.impeccable/review/tweaks10/`.
- **Whole-app plan, round 17.** Built: the "Text size" setting, the playtest's travelling cards, the
  phone's four life totals and the mana palette that earlier rounds left for later. Passed over:
  changing the owned count from the seal on the card (10B), the analysis's chapters down the left
  (14B) and the binder at reading size with scrolling (22B). Captures and the comparison page in
  `.impeccable/review/tweaks12/`.
- **Whole-app plan, round 18.** Built: all 27 changes and 8 effects, the binder's turning leaf (E7A)
  over its slide (E7B). Not proposed, for later: the playtest and the search results on felt, marks
  on the card's art, an index that stays beside the analysis. Captures and the comparison page in
  `.impeccable/review/tweaks13/`.
- **A deck's art, round 19.** Built: the "Illuminated page" set, one version for each of the nine
  places a deck or its cards show art (1A 2B 3B 4C 5C 6A 7B 8B 9A). Passed over, 23 other versions:
  among them the stained-glass header of five cards (5D), the page that turns as a deck opens (9B)
  and "Use as cover" in the card's sheet (8C). Captures and the comparison page in
  `.impeccable/review/tweaks14/`.
- **Readability and effects, round 20.** Built: 19 changes and 6 effects across the app, with 13A
  (the cards the mana pays for edged in gilt), 17A (the collection's editions as a shelf of tiles)
  and 18A (a deck's cover filling a player's plaque). Passed over: dimming the cards the mana does
  not pay for (13B), an index in columns with every edition open (17B) and the cover as a plate set
  in the plaque (18B). Captures and the comparison page in `.impeccable/review/tweaks15/`.
- **Readability and effects, round 21.** Built: 16 changes and 6 effects, with 2A (a bar of the
  lands each color has, marked where the deck asks), 3A (the deck's figures on a plate over its
  cover), 4A (small types sharing a row of the grid), 5A (two covers facing each other over their
  figures), 6A (suggestions as whole cards), 7A (who a wished card is for, under it), 8A (the new
  deck's book beside its form), 9A (three books on the first visit) and E2A (embers over the
  cover). Refused: the curve built from the cards' art with its rise (1, E6), which seemed to lose the
  color and type charts and read as clutter, and the card sheet's "In your decks" (13), which seemed to
  take the rulings and the legality away. Passed over: shares of symbols against lands (2B), a strip or words for the deck's
  figures (3B, 3C), one flow of cards with title cards (4B), a comparison table (5B), suggestions in
  rows (6B), the wishlist grouped by deck (7B), the name typed on the cover (8B), three steps (9B), a
  sheen or mist over the cover (E2B, E2C). Asked for the next round: other versions of E2 and E3, a
  clearer button to close a deck, a better shuffle (E4), a life counter that says plainly who gains,
  loses and is out (E5), and a match log for more than one opponent. Captures and the comparison
  page in `.impeccable/review/tweaks16/`.
- **Readability and effects, round 22.** Built: 11 changes and 5 effects, with 1A ("‹ My decks" over an
  open deck's name), 2A (opponents as chips), 4B (the word "invalid" on the format's chip), 6A (a word under
  each figure of the diagnosis), 8A (the playtest's log by turn), E2A (a weather for each color over the
  cover), E3A (the page folds into the book), E4A (a shuffle over the table) and E5A (a band and a sash on
  the plaque). Passed over: a ribbon or a labelled button at the end of the actions to close a deck (1B,
  1C), a count of opponents with a field each or a drawn table (2B, 2C), a warning triangle on the chip
  (4A), a scale under each figure (6B), folded turns (8B), a light that follows the pointer, a candle or
  gold leaf over the cover (E2B, E2C, E2D), the page turning on its spine or the cover landing with a shine
  (E3B, E3C), a fan or packets (E4B, E4C), gashes and cracks, or a bar of life and a seal (E5B, E5C).
  Captures and the comparison page in `.impeccable/review/tweaks17/`.
- **Checked figures, icons and identity, round 23.** Built: 13 corrections from checking the app's figures
  against sums made apart and against the real Scryfall, 9 changes and 4 effects, with 1B (icons drawn as an
  illumination, one detail in gold), 2A (an emblem beside each card type's name), 3A (the forge's flame over
  the grimoire), 4A (an engraved plate on empty pages), 5A (the deck's cover as the playtest's mat), 6B (the
  collection's six dearest cards), 7B (the list as it was read, before importing it), the desk's color, art in the
  checklist, E1A (icons that move as what they draw), E2A (a rolling die for the wait), E3B (a glow in the
  card's colors as it reaches the table) and E4A (a seal when the deck becomes legal). Passed over: icons as pen
  strokes or woodcuts (1A, 1C), type emblems in a medallion (2B), a closed grimoire with a clasp or an illuminated D as
  the mark (3B, 3C), a medallion on empty pages (4B), green felt or a parchment map as the mat (5B, 5C), the one dearest
  card across the collection's page (6A), only the counts of a list (7A), icons whose gold alone shines (E1B),
  a writing quill or a turning page for the wait (E2B, E2C), the type's emblem over a card arriving (E3A) and a
  band across the page for a legal deck (E4B). Asked for the next round: simpler icons, with fewer facets and closer to
  Magic, and a true D20. Captures and the comparison page in `.impeccable/review/tweaks18/`.
- **Icons cut like a card's symbols, round 24.** Built: 10 changes and 3 effects, with 1B (solid shapes with one
  part in gold), 2A (the D20's ten faces, the upper one in gold), 3B (each card type on a gold disc), 4A (a book for My
  decks), 5A (a shelf for the collection), 6A (the D20 for the playtest), 7A (a skull for the graveyard), 8A (a crown for
  the commander), 9A (the flame over the book as two solid shapes, on the card back too), one drawing for each job, E1B (a
  D20 that rolls and lands on its gold face for the wait), E2A (icons that move as what they draw) and a D20 for each player
  to draw who starts. Passed over: shapes of one colour, round strokes, every icon on a disc or the Game Icons library (1A, 1C,
  1D, 1E), a hexagon with "20", an outline or shaded faces for the die (2B, 2C, 2D), type drawings with no disc or of
  other objects (3A, 3C), cards or a deck box (4B, 4C), a binder or a chest (5B, 5C), a tapped card (6B), a tombstone
  (7B), a helm (8B), the flame in a D20 or on a card (9B, 9C), a die that never stops or five stones for the wait (E1A,
  E1C) and icons that turn like a tapped card or gleam (E2B, E2C). Captures and the comparison page in
  `.impeccable/review/tweaks19/`.
- **Icons drawn for 16 to 18px, round 25.** Built: 42 of the 64 drawings redone on one rule (no part or gap under a
  pixel at that size), with 1B (a fan of three cards, the middle one in gold), 2A (crossed swords with gold guards),
  3A (the button's D20 with three edges; the rolling die keeps its ten faces), 4A (a card with a gold arrow to tap and
  untap), 5A (a sheet with the arrow leaving or entering for export and import), 6A (a thicker lens with its spark) and
  7A (a fuller spark and wand), larger icons in the menus of actions and their focus ring drawn inside. Passed over:
  a fan led by its last card or two cards (1A, 1C), one sword or a sword on a shield (2B, 2C), a D20 with no edges
  (3B), a card lying or standing with no arrow (4B), a box with a thicker arrow (5B), an empty lens (6B) and a single
  star (7B). Captures and the comparison page in `.impeccable/review/tweaks20/`.
- **Icons closer to the game, round 26.** Built: 62 of the 64 drawings redone (the D20 and the analysis bars stay), 14
  Lucide icons replaced by our own, with 1A (a solid shape with one part in gold), 3A (a page under a wax seal to save),
  4A (a bin with a gold handle), 5A (a globe with a gold band), 6A (a lens with a gold ring), 8A (a flame, an anvil and a
  hood as the seals of sorcery, artifact and planeswalker), a notice known by its outline and an engraving on each empty
  page. Passed over: lit candles or towers for the analysis (2A, 2B: the user did not like the candles), light and shade
  in each icon (1B), a disk (3B), a torn or burning card to delete (4B, 4C), an armillary sphere (5B), a card under the
  lens (6B), a book and a ring as seals (8B). Captures and the comparison page in `.impeccable/review/tweaks21/`.
- **Clearer first screens, round 27.** Built: 11A (the collection's totals, worth by rarity and most valuable cards in
  one band), 12B (a card has its printed name everywhere, with the English one under it in the list and on its sheet),
  13B (a verdict over the analysis, which counts the urgent fixes before it grades), 14B (one menu on an open deck, its
  actions as tiles), 15A (wider checklist columns, so no name is cut) and 16 (the theme set before the first paint).
  Passed over: a line that opens the most valuable cards (11B), a column beside the grid (11C, the list's names broke
  into several lines), the printed name alone (12A), English everywhere (12C), a warning inside the score (13A), a score
  that loses points for an urgent fix (13C, it changed the score of every saved deck), the single menu as a list (14A),
  two menus with different actions (14C) and the edition under the checklist's names (15B). Captures and the comparison
  page in `.impeccable/review/tweaks22/`.
- **Phones and what leaves the app, round 28.** Built: the repairs from checking every function (undoing a mulligan,
  zones mixed in exported lists, real-size proxies too near the edge, a cap on imported copies, a pinned phone header that
  hid cards), 1 (one export window that shows what leaves), 2A (the exported image as a page with the whole list), 3A (whole
  names in the phone editor, the art as a stamp), 4A (the phone's opening hand in rows, then a strip of large cards), 5A
  (the hand's card enlarged over itself), 6A (the life counter's history beside larger totals), 7 (versions with a name), 8
  (buttons for the notes' marks), 9A (the rarity's gem), 10 (a phone menu with only what can be done), E1A (the hand gathered
  in a mulligan), E2 (a card that greys or burns as it leaves play) and E3A (the table untapped in a wave). Passed over: a
  wide image with the cover alone (2B), the name over the stepper (3B), the phone's hand always in rows (4B), the enlarged
  card held at the right (5B), larger totals with the history folded (6B), the price under the rarity (9B), a hand stacked
  before it goes back (E1B) and the sample hand in one row, whose cards came out too small. Captures and the comparison page
  in `.impeccable/review/tweaks23/`.
- **Reading, wide screens and controls, rounds 29 and 30.** Built: a larger text on larger windows with more sizes, a
  calmer dark theme, the app's own dropdowns, editions with their art, split cards read on their side in the app's
  language, a wider editor; then one look for every control: the closed dropdown with its arrow in a cell (1A), the
  square close button (3A), the count on a plate (4A), one size of button (5), the app's radio, slider and toggle (6) and
  the plate of tools over a card (7). In the wide header (2A) only the commanders stand, larger, and not the two spells of
  the proposal. Passed over: the fan of five cards in that header, the English picture in place of a blurred one, the
  dropdown with a double frame (1B) or as a line (1C), the header as a table of contents (2B), low (2C) or with the art at
  the left (2D), the round close button (3B) or with its word (3C) and the count between coins (4B). Captures and the
  comparison pages in `.impeccable/review/tweaks24/` and `tweaks25/`.
- **Editions as art thumbnails** (round 9, option D2). The card sheet's editions as small crops
  of each printing's art with the set code under them, to choose an edition by its art. Passed
  over for the list with set names and prices.
