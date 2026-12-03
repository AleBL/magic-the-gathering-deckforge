---
name: MTG Deck Forge
description: A grimoire open on a leather desk for building, testing and keeping Magic decks, offline first.
colors:
  parchment-ground: '#efe2c4'
  parchment-page: '#fcf6e8'
  parchment-raised: '#e6d6b3'
  parchment-pressed: '#dac7a0'
  gall-ink: '#1f160f'
  gall-ink-secondary: '#46331f'
  gall-ink-muted: '#5a432f'
  candle-ground: '#2f2620'
  candle-page: '#3a2f28'
  candle-raised: '#443830'
  candle-pressed: '#4f4238'
  candle-ink: '#f6ead2'
  candle-ink-secondary: '#e0cfb0'
  candle-ink-muted: '#ccb89a'
  leather-desk: '#2a211d'
  leather-desk-dark: '#231d1a'
  leather-edge: '#120e0c'
  on-desk: '#f6ead2'
  on-desk-muted: '#dbc9a8'
  bright-gilt: '#f2c75c'
  gilt: '#6b4c0e'
  vermilion-ribbon: '#c8441f'
  vermilion-deep: '#a83818'
  vermilion-lit: '#d9552f'
  sea-green-ribbon: '#2a7a72'
  on-ribbon: '#fff7e6'
  rubric: '#9e3f13'
  rubric-bright: '#ff8a57'
  worn-gilt: '#8c6a3a'
  worn-gilt-dark: '#8f6b3a'
  pass-green: '#2f6b1f'
  pass-green-bright: '#a6dc8f'
  fail-crimson: '#a3231b'
  fail-crimson-bright: '#ffab9a'
  warning-umber: '#7a4a08'
  warning-umber-bright: '#efbf6c'
typography:
  decor-title:
    fontFamily: "'Grimoire Figures', 'Cinzel Decorative', 'Cinzel Variable', ui-serif, Georgia, serif"
    fontSize: '2rem'
    fontWeight: 700
    lineHeight: 1.15
    fontFeature: 'lnum, tnum'
  wordmark:
    fontFamily: "'Grimoire Figures', 'Cinzel Decorative', 'Cinzel Variable', ui-serif, Georgia, serif"
    fontSize: '21px'
    fontWeight: 700
    lineHeight: 1
    letterSpacing: '0.03em'
  section-name:
    fontFamily: "'Cinzel Variable', ui-serif, Georgia, serif"
    fontSize: '1rem'
    fontWeight: 700
    lineHeight: 1.375
    letterSpacing: '0.04em'
    fontFeature: 'lnum, tnum'
  count:
    fontFamily: "'Cinzel Variable', ui-serif, Georgia, serif"
    fontSize: '1.125rem'
    fontWeight: 700
    lineHeight: 1
    fontFeature: 'lnum, tnum'
  ribbon-label:
    fontFamily: "'Alegreya Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: '14px'
    fontWeight: 500
  format-tag:
    fontFamily: "'Cinzel Variable', ui-serif, Georgia, serif"
    fontSize: '12px'
    fontWeight: 600
    lineHeight: '20px'
    letterSpacing: '0.03em'
    fontFeature: 'lnum, tnum'
  book-text:
    fontFamily: "'Alegreya Variable', ui-serif, Georgia, serif"
    fontSize: '0.875rem'
    fontWeight: 400
    fontFeature: 'lnum, tnum'
  body:
    fontFamily: "'Alegreya Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: '0.9375rem'
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "'Alegreya Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: '0.75rem'
    fontWeight: 500
    lineHeight: 1.4
rounded:
  sm: '4px'
  md: '6px'
  lg: '8px'
  xl: '12px'
  2xl: '16px'
  full: '9999px'
spacing:
  xs: '4px'
  sm: '8px'
  md: '16px'
  lg: '24px'
  xl: '32px'
  2xl: '48px'
components:
  button-primary:
    backgroundColor: '{colors.vermilion-ribbon}'
    textColor: '{colors.on-ribbon}'
    rounded: '{rounded.lg}'
    padding: '8px 16px'
  button-primary-hover:
    backgroundColor: '{colors.vermilion-deep}'
    textColor: '{colors.on-ribbon}'
  button-secondary:
    backgroundColor: '{colors.parchment-page}'
    textColor: '{colors.gall-ink}'
    rounded: '{rounded.lg}'
    padding: '8px 16px'
  button-ghost:
    textColor: '{colors.gall-ink-secondary}'
    rounded: '{rounded.lg}'
    padding: '8px 16px'
  button-danger:
    backgroundColor: '{colors.fail-crimson}'
    textColor: '{colors.on-ribbon}'
    rounded: '{rounded.lg}'
    padding: '8px 16px'
  desk-header:
    backgroundColor: '{colors.leather-desk}'
    textColor: '{colors.on-desk}'
    height: '56px'
  ribbon:
    backgroundColor: '{colors.sea-green-ribbon}'
    textColor: '{colors.on-ribbon}'
    typography: '{typography.ribbon-label}'
    padding: '16px 16px 36px'
  ribbon-current:
    backgroundColor: '{colors.vermilion-ribbon}'
    textColor: '{colors.on-ribbon}'
    padding: '16px 16px 36px'
  book-page-left:
    backgroundColor: '{colors.parchment-ground}'
    textColor: '{colors.gall-ink}'
    padding: '16px'
  book-page-right:
    backgroundColor: '{colors.parchment-page}'
    textColor: '{colors.gall-ink}'
    padding: '16px 20px'
  zone-bookmark:
    backgroundColor: '{colors.parchment-raised}'
    textColor: '{colors.gall-ink-secondary}'
    typography: '{typography.label}'
    rounded: '{rounded.md}'
    padding: '8px 14px'
  zone-bookmark-active:
    backgroundColor: '{colors.parchment-page}'
    textColor: '{colors.gall-ink}'
  zone-count-active:
    backgroundColor: '{colors.gilt}'
    textColor: '{colors.parchment-page}'
    rounded: '{rounded.sm}'
    padding: '0 6px'
  section-name:
    textColor: '{colors.rubric}'
    typography: '{typography.section-name}'
  section-count:
    textColor: '{colors.gilt}'
    typography: '{typography.count}'
  format-tag:
    textColor: '{colors.gall-ink}'
    typography: '{typography.format-tag}'
    rounded: '{rounded.sm}'
    padding: '0 6px'
  theme-choice:
    backgroundColor: '{colors.parchment-raised}'
    textColor: '{colors.gall-ink-secondary}'
    rounded: '{rounded.lg}'
    padding: '2px'
  theme-choice-selected:
    backgroundColor: '{colors.parchment-page}'
    textColor: '{colors.gall-ink}'
    rounded: '{rounded.md}'
    padding: '4px 10px'
---

# Design System: MTG Deck Forge

Direction for every UI change. Token names and values live in
[docs/DESIGN_TOKENS.md](docs/DESIGN_TOKENS.md); this file says what they are for. Icon
suggestions and future themes are in [docs/IDENTITY_ROADMAP.md](docs/IDENTITY_ROADMAP.md).

This is a staging experiment. It records the world as built on `ux/11-grimoire-world`; the
user may still revise it. The worlds before it, **Caixa de deck** (petrol band, divider tabs,
white labels), **The Forge** (ash and steel, leather band, bronze) and the older **Binder**
(cream paper, warm graphite, a serif), are gone from the app and survive only as proposed theme
options in the roadmap.

## Overview

**Creative North Star: "Grimório"**

The app is a grimoire open on a leather desk. Dark leather surrounds everything in both themes;
the header lies on it with the mark and wordmark in parchment, and ribbons hang from its top
edge over the book to mark the section you are in. From `sm` up the content is the book: a
parchment page framed in a double gilt rule, lying on the desk with a deep shadow. In the deck
manager the two panes become facing pages, the contents of your decks on the darker left page
and the open deck on the right, with a gilt spine between them. Light mode is cream
parchment; dark mode is candle-lit parchment, darker but still warm and a step lighter than
the desk around it.

The world answers the user's round-5 request for more colour, more game atmosphere and a
different organisation: the screens are reorganised as a book with ribbons, while controls,
fields and dialogs stay standard Operate-mode interface. Card art still leads wherever a card
is shown, and mana colours still mean colour identity and nothing else.

Provenance: replacement of Caixa de deck; chosen by the user in round 6 from four variations of
the round-5 "illustrated rulebook" (re-roll 4 of `seed:6665d7e8d84691ec`, degraded roll, no
catalog challengers), code-led.

**Direction:**

- **Product.** A workbench to build, test and keep Magic decks and a collection, offline
  first, in three locales, for players who build their own lists.
- **Character.** A book you work in: warm, ceremonial in its titles, plain in its controls.
- **Moments.** (1) Card art. (2) The open deck's decorative title and its format tag. (3) One
  main chart per analysis screen.

**Key Characteristics:**

- Leather desk around a parchment book, in both themes; cream pages light, candle-lit pages dark.
- Ribbons for navigation, all one length: sea green, the current one vermilion. Labels in
  Alegreya Sans 14px, mixed case, centred in the ribbon's body.
- The deck manager has no title band (the current ribbon names the section). With a deck open,
  its version history and the contents-page toggle are icon buttons in the deck's action row,
  which sits on the title's line; with no deck open a slim row keeps New deck and Import/Export.
- Tailwind's small steps are one notch up (`text-xs` 13px, `text-sm` 15px), card names read at
  16px and section names at 18px.
- Alegreya and Alegreya Sans have short lowercase letters, so the body sets
  `font-size-adjust: 0.5`: their x-height becomes half the font size and small text reads at
  its size. Cinzel's capitals opt out (`font-size-adjust: none`).
- Vermilion for the primary action and the current ribbon; rubric red-orange for section names,
  links and selection; gilt for frames, rules, counts and focus.
- Four faces: Cinzel Decorative for the wordmark and the open deck's title, Cinzel capitals for
  section names, counts, ribbons and format tags, Alegreya for deck and card names, Alegreya
  Sans for the interface.
- The deck manager as a two-page spread with a gilt spine; sections ruled in gilt.

## Colors

Parchment and oak-gall ink inside, leather outside, three tooled colours (vermilion, sea green,
gilt); every other hue belongs to mana or to status.

### Primary

- **Vermilion Ribbon** (`vermilion-ribbon`, the same in both themes): the primary button (Edit,
  Save) and the current ribbon, with `on-ribbon` parchment-white text. Hover is a step deeper
  in light (`vermilion-deep`) and a step brighter in dark (`vermilion-lit`). Vermilion sits
  near mana red, so it only ever fills chrome, never a pip.
- **Rubric** (`rubric` light, `rubric-bright` dark): vermilion as ink. Section names, links,
  the content-tab rule, the open zone bookmark's edge, the open contents entry and text
  selection (`accent-soft`, the rubric at 12-15%).

### Secondary

- **Sea Green Ribbon** (`sea-green-ribbon`): the ribbons for the sections you are not in, with
  `on-ribbon` text. Nothing else uses it.
- **Gilt** (`gilt` light, `bright-gilt` dark): the book's tooling. The double frame round the
  book, the spine, the rule after each section name, section counts, card quantities, the
  format tag's border, the open zone's count and the keyboard focus ring.
- **Bright Gilt** (`bright-gilt`): also the desk's own accent in both themes: the spark in the
  brand mark and the current tab of the phone's bottom bar.

### Tertiary

- **Leather Desk** (`leather-desk` light, `leather-desk-dark` dark, `leather-edge` for its
  seam with the phone bar): the page container, the header and the bottom bar. Text on it is
  `on-desk` parchment, quieter text `on-desk-muted`. Focus on the desk is parchment, because
  the light theme's dark gilt would not reach 3:1 against leather.
- **Worn Gilt** (`worn-gilt`, `worn-gilt-dark`): the "on" track of the effects switch, quieter
  than the gilt so a setting never outshines the work.

### Neutral

- **Parchment** (`parchment-ground` page and left page, `parchment-page` panel, modal and right
  page, `parchment-raised` input, hover and inactive bookmark, `parchment-pressed` selected):
  the light theme.
- **Candle-lit parchment** (`candle-ground`, `-page`, `-raised`, `-pressed`): the dark theme.
  Each step reads about 1.14-1.17:1 against the next.
- **Oak-gall ink / Candle ink** (`gall-ink-*` light, `candle-ink-*` dark): primary, secondary
  and muted text. Lines are the primary text at 15-16% and 27-30% alpha.
- All Tailwind grey families (gray, slate, zinc) resolve to the one parchment ramp.

### Status

- **Pass green, fail crimson, warning umber** (dark and bright pairs): valid and invalid
  decks, errors, unsaved edits and missing cards. Each always travels with a label or an icon.
  The danger role is a crimson distinct from vermilion, and carries its own icon and words.

### Named Rules

**The Mana Owns the Hues Rule.** Blue, red, green, yellow and purple mean W/U/B/R/G. The chrome
never uses them as brand colour; charts draw magnitude in the parchment ramp, not blue.

**The Three Tools Rule.** The book's colours are vermilion, sea green and gilt, nothing else.
Vermilion fills only the primary action and the current ribbon; sea green fills only the other
ribbons; gilt draws lines, counts and focus and fills only the open zone's count.

**The Roles Not Shades Rule.** Components use the semantic roles (`surface-*`, `fg*`, `line*`,
`primary`, `accent`, `gilt`, `ribbon*`, `chrome*`), which switch under `html.dark`. No `dark:`
pairs for colour.

## Typography

**Display Font:** Cinzel Decorative (wordmark, open deck's title) and Cinzel (section names,
counts, ribbons, format tags), with Georgia
**Book Font:** Alegreya (deck names in the contents, card names in the list), with Georgia
**Body Font:** Alegreya Sans (the interface), with system-ui

**Character:** Roman inscriptional capitals for what names a place in the book, a calligraphic
book serif for the names you collect, and the same family's humanist sans for everything you
operate. All four are self-hosted (`@fontsource`), open licence, not WotC faces.

### Hierarchy

- **Decorative title** (700, 24px phone / 32px from `lg`, 1.15): the open deck's title. It
  outranks the page title above it. The wordmark on the desk uses the same face at 21px.
- **Section name** (Cinzel 700, 16px, 0.04em tracking): a deck section's name in rubric.
- **Count** (Cinzel 700, 18px, 1): a section's card count in gilt at the end of its rule.
- **Ribbon label** (Cinzel 600, 13px, 0.05em): the header ribbons.
- **Format tag** (Cinzel 600, 12px; 14px large): the format and its verdict.
- **Book text** (Alegreya 400): deck names in the contents and card names in the list; card
  quantities take Cinzel in gilt.
- **Body** (Alegreya Sans 400, 15px, 1.6): running text. Interface text is 14px at 500.
- **Label** (Alegreya Sans 500-600, 12px, 1.4): zone bookmarks, meta and small controls.

### Named Rules

**The One Heavy Rule.** Weight 700 is set in exactly one CSS rule (the display faces: titles,
the wordmark, section names and counts); `style-baseline.json` allows one heavy-weight rule
(`heavyWeights: 1`) and raising it needs a new decision here.

**The Capitals From the Face Rule.** Capitals come only from Cinzel's own letterforms, on things
that name a place in the book (wordmark, deck title, section names, counts, ribbons, format
tags), lightly tracked (0.03-0.05em). No `text-transform`: the interface text is sentence case,
and `uppercase` stays at 4 (set and language codes from the game's own data).

**The Lining Figures Rule.** Cinzel and Alegreya draw old-style figures, where "01" reads as
"OI". Every element set in a book face sets `lining-nums tabular-nums`, and Cinzel Decorative
borrows its digits from Cinzel through the `Grimoire Figures` face (digits only, by
`unicode-range`). `body` keeps `tabular-nums` for everything else.

## Layout

The desk is the page container (`chrome` in both themes). The header lies on it, 64px minimum,
with the mark and wordmark left and the profile right; from `sm` (640px) the ribbons hang from
its top edge, centred and absolutely placed, down over the book. Below the header, from `sm`
up, the content is the book: 4px top and 16px side and bottom margin on the desk, a 4px double
gilt frame, 8px corners. Below `sm` the page fills the screen and the ribbons become the bottom
tab bar on the desk.

My decks is a two-page spread from `lg` (1024px): a 300px (320px from `xl`) contents page on
the left in the ground colour, a 2px gilt spine, and the open deck on the right in the panel
colour, with no gap or card frames between them. Below `lg` the panes stack as panels. The
rail's name, search and tag filter stay pinned at the top of the contents page while the decks
scroll under them. Search is a field, a filter row and the card grid. Spacing runs on an 8px
base (`spacing` tokens). Touch targets are at least 44px below `sm`.

## Elevation & Depth

Flat inside the book. In dark mode depth comes from surface steps and hairlines; in light mode
from small neutral shadows tinted with the ramp's ink (`rgb(39 28 21)`), never coloured. The one
large shadow in the world is the book lifting off the desk (`0 20px 48px -20px rgb(0 0 0 /
0.75)`), from `sm` up. Glass (16px blur, fill 0.92-0.94) is for things that float over content:
the command palette and menus. Modals and panels are solid pages.

**The No Glow Rule.** No coloured shadows, gradient text, halos or radial washes. Gilt is a line
or a numeral, never a sheen.

## Shapes

Gently rounded controls (8px buttons, 6px theme options, 12px panels, modals and chart frames,
full pills for avatars and switches). The book is an 8px-cornered page in a double rule. The
world adds two silhouettes:

- **The ribbon:** a square-topped band with a swallowtail cut (`clip-path` notch at 80% of its
  height). The current ribbon hangs 24px longer than the rest; hovering an inactive ribbon
  lengthens it by 8px over 200ms, the world's one authored motion.
- **The bookmark:** a zone tab with 6px top corners rising from the zone row; the open one
  takes the page colour, a rubric outline on top and sides, and covers the rule by 1px.

The contents page drops card shapes: each deck is a ruled entry on a dotted hairline, the open
one tinted rubric with a solid rubric underline. Format tags are square-cornered (4px) with a
gilt border, like a stamped label, not a pill.

## Components

### Buttons

- **Shape:** gently rounded (8px), 44px minimum height on phones.
- **Primary:** vermilion with parchment-white text in both themes. One per screen; the deck's
  Edit button is the main example.
- **Hover / Press:** a colour step, a 0.98 press scale. No lift or glow.
- **Secondary / Ghost / Danger:** panel with a strong hairline; text only; fail crimson.
  Destructive actions live in menus and ask for confirmation. Colour never encodes which
  action a button runs.

### Navigation

- **Ribbons (from `sm`):** Cinzel labels on sea-green swallowtail ribbons hanging from the top
  of the desk; the current one vermilion and longer. Focus on them is parchment.
- **Content tabs (Cards, Strategy, Stats):** text tabs on a hairline; the current one takes ink
  and a 2px rubric rule.
- **Bottom tabs (phone):** icon over label on the leather bar; inactive in `on-desk-muted`, the
  current one bright gilt.

### Book spread (signature)

The deck manager from `lg`: contents on the left page (ruled entries, deck names in Alegreya,
format tags), the open deck on the right page. "View all decks" is a rubric line underlined in
gilt, not a boxed button. The verdict banner and the missing-cards note become page notes: no
fill, gilt rules above and below, the banner's lead in italics.

### Section heading (signature)

A deck section's name in rubric Cinzel capitals, a gilt hairline (55% opacity) running to the
right, and the count in gilt Cinzel at its end. Card rows under it show the quantity in gilt
Cinzel numerals and the name in Alegreya.

### Zone bookmarks

A deck's zones (main deck, sideboard, maybe, tokens) as bookmarks on one row, each with its
count in a small 4px-cornered tab. Inactive bookmarks are raised parchment with secondary text;
the open one is page-coloured with a rubric outline and its count turns solid gilt.

### Format tag

A deck's format and its verdict: the format in Cinzel, then a check or a cross in pass green or
fail crimson, with an accessible label, so it never rests on colour alone. A gilt-bordered tag
in every contents entry; large beside the open deck's title, with a soft status fill and a
status border at 60%.

### Theme choice

Two named options, Light and Dark, in a small radio group in the profile menu, so the theme is
read rather than inferred from a track colour. The selected option is a page surface with a
faint shadow (the pressed surface in dark). The effects setting stays an on/off switch with a
worn-gilt track.

### Brand mark

A card standing on an anvil with a bright-gilt spark, in `currentColor` (parchment) on the
desk. It replaced the Planeswalker symbol.

## Do's and Don'ts

### Do:

- **Do** take every colour from a role token; raw shades only inside `variables.css`.
- **Do** use the 700 weight only through the one display rule: titles, the wordmark, section
  names and counts.
- **Do** set lining figures on every element in a book face, and keep Cinzel Decorative's
  digits on `Grimoire Figures`.
- **Do** show a deck's format and legality with the format tag, wherever a deck is listed or
  opened.
- **Do** move between sections with ribbons and between zones with bookmarks; head deck
  sections with a rubric name, a gilt rule and a gilt count.
- **Do** keep one curve (`--ease-out`), short durations and named transitions; the ribbon's
  lengthening is the only authored motion, and loops are for live state only.
- **Do** give every interactive element `:focus-visible` (gilt on the page, parchment on the
  desk), and keep text roles at WCAG AA in both themes.

### Don't:

- **Don't** use W/U/B/R/G hues for chrome, brand or chart series that are not colour identity.
- **Don't** fill a surface with vermilion other than the primary button and the current
  ribbon; selected states use the rubric tint (`accent-soft`) and a rubric edge.
- **Don't** set any weight above 600 outside the display rule.
- **Don't** use `text-transform` capitals or tracking on interface text; capitals come from
  Cinzel, on names of places in the book, and no kickers or eyebrow labels.
- **Don't** frame panels or deck entries as cards inside the spread's pages; on the book they
  are ruled entries and page notes.
- **Don't** add `transition: all`, coloured shadows, glows or gradient text.
- **Don't** use Wizards of the Coast trademarks or licensed fonts.

### Known open items

- Two selection controls drawn over card art still use a solid vermilion fill: the main-zone
  toggle in the card hover menu (`CardItemHoverControls`) and the playmat card's zone button
  (`DeckStackPlaymatCard`). Every other selected state uses the rubric tint.
- Alegreya Sans has no 600 weight, so `font-semibold` interface text renders at 700.

## Checks

- `yarn style:check` counts the signals above against ceilings in
  `scripts/style-baseline.json` that only go down. The world holds `heavyWeights` at 1 (the
  single display-weight rule for the Cinzel faces) and `uppercase` at 4 (set and language
  codes only). Raising either needs a new decision here.
- `yarn test:e2e:visual` captures the main screens in light and dark, desktop and phone, into
  `visual-results/` for review by eye.
- `e2e/contrast.spec.ts` keeps text roles at WCAG AA in both themes; the Grimório build passes
  it.
