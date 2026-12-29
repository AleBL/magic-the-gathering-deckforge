---
name: MTG Deck Forge
description: A grimoire open on a card table's green felt for building, testing and keeping Magic decks, offline first.
colors:
  parchment-ground: '#f3ead6'
  parchment-page: '#fffbf2'
  parchment-raised: '#eae0c9'
  parchment-pressed: '#ddd0b4'
  gall-ink: '#1f160f'
  gall-ink-secondary: '#3b2a18'
  gall-ink-muted: '#4a3624'
  slate-ground: '#15171a'
  slate-page: '#1f2226'
  slate-raised: '#2c3036'
  slate-pressed: '#3b4048'
  slate-ink: '#f1ece0'
  slate-ink-secondary: '#dcd6c8'
  slate-ink-muted: '#bdb8ab'
  felt-desk: '#1e3a2f'
  felt-desk-dark: '#18302a'
  felt-edge: '#0e1f18'
  on-desk: '#f6ead2'
  on-desk-muted: '#dbc9a8'
  bright-gilt: '#f2c75c'
  gilt: '#6b4c0e'
  slate-gilt: '#e8c56d'
  slate-gilt-line: '#7f7045'
  vermilion: '#c8441f'
  vermilion-deep: '#a83818'
  vermilion-lit: '#d9552f'
  on-vermilion: '#fff7e6'
  sea-green: '#2a7a72'
  sea-green-bright: '#6cc4b8'
  rubric: '#9e3f13'
  rubric-bright: '#ff8a57'
  worn-gilt: '#8c6a3a'
  worn-gilt-dark: '#8f6b3a'
  cloth-white: '#6d5a33'
  cloth-blue: '#17405c'
  cloth-black: '#2c2433'
  cloth-red: '#6a2114'
  cloth-green: '#1d4a2e'
  cloth-gold: '#5a4412'
  cloth-colorless: '#3a3e42'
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
  tab-label:
    fontFamily: "'Alegreya Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: '15px'
    fontWeight: 500
  total:
    fontFamily: "'Grimoire Figures', 'Cinzel Decorative', 'Cinzel Variable', ui-serif, Georgia, serif"
    fontSize: '22px'
    fontWeight: 700
    lineHeight: 1
    fontFeature: 'lnum, tnum'
  format-tag:
    fontFamily: "'Cinzel Variable', ui-serif, Georgia, serif"
    fontSize: '14px'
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
    fontSize: '1rem'
    fontWeight: 400
    lineHeight: 1.6
  field-label:
    fontFamily: "'Alegreya Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: '1rem'
    fontWeight: 500
    lineHeight: 1.375
  label:
    fontFamily: "'Alegreya Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: '0.875rem'
    fontWeight: 500
    lineHeight: 1.4
  minor-heading:
    fontFamily: "'Cinzel Variable', ui-serif, Georgia, serif"
    fontSize: '16px'
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: '0.05em'
    fontFeature: 'lnum, tnum'
  card-name:
    fontFamily: "'Alegreya Variable', ui-serif, Georgia, serif"
    fontSize: '30px'
    fontWeight: 600
    lineHeight: 1.25
    fontFeature: 'lnum'
  rules-text:
    fontFamily: "'Alegreya Variable', ui-serif, Georgia, serif"
    fontSize: '17px'
    fontWeight: 400
    lineHeight: 1.625
    fontFeature: 'lnum'
  figure:
    fontFamily: "'Cinzel Variable', ui-serif, Georgia, serif"
    fontSize: '24px'
    fontWeight: 700
    lineHeight: 1.25
    fontFeature: 'lnum, tnum'
  life-total:
    fontFamily: "'Grimoire Figures', 'Cinzel Decorative', 'Cinzel Variable', ui-serif, Georgia, serif"
    fontSize: '32px'
    fontWeight: 700
    lineHeight: 1
    fontFeature: 'lnum, tnum'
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
    backgroundColor: '{colors.vermilion}'
    textColor: '{colors.on-vermilion}'
    rounded: '{rounded.lg}'
    padding: '8px 16px'
  button-primary-hover:
    backgroundColor: '{colors.vermilion-deep}'
    textColor: '{colors.on-vermilion}'
  button-add:
    backgroundColor: '{colors.parchment-page}'
    textColor: '{colors.rubric}'
    rounded: '{rounded.lg}'
    height: '36px'
  button-add-hover:
    backgroundColor: '{colors.vermilion}'
    textColor: '{colors.on-vermilion}'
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
    textColor: '{colors.on-vermilion}'
    rounded: '{rounded.lg}'
    padding: '8px 16px'
  desk-header:
    backgroundColor: '{colors.felt-desk}'
    textColor: '{colors.on-desk}'
    height: '56px'
  book-tab:
    textColor: '{colors.on-desk-muted}'
    typography: '{typography.tab-label}'
    rounded: '{rounded.lg}'
    padding: '9px 18px'
  book-tab-current:
    backgroundColor: '{colors.parchment-ground}'
    textColor: '{colors.gall-ink}'
    typography: '{typography.tab-label}'
    rounded: '{rounded.lg}'
    padding: '8px 20px 14px'
  chip-selected:
    backgroundColor: 'rgb(42 122 114 / 0.15)'
    textColor: '{colors.gall-ink}'
    rounded: '{rounded.full}'
    padding: '6px 12px'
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
  theme-swatch:
    backgroundColor: '{colors.parchment-page}'
    textColor: '{colors.gall-ink-secondary}'
    rounded: '{rounded.lg}'
    padding: '6px 6px 8px'
  theme-swatch-selected:
    backgroundColor: 'rgb(42 122 114 / 0.15)'
    textColor: '{colors.gall-ink}'
    rounded: '{rounded.lg}'
  menu-group:
    textColor: '{colors.rubric}'
    typography: '{typography.minor-heading}'
  figure:
    textColor: '{colors.gilt}'
    typography: '{typography.figure}'
  minor-heading:
    textColor: '{colors.rubric}'
    typography: '{typography.minor-heading}'
  collection-row-owned:
    backgroundColor: '{colors.parchment-page}'
    textColor: '{colors.gall-ink}'
    rounded: '{rounded.lg}'
    padding: '0 10px'
    height: '32px'
  wishlist-marked:
    backgroundColor: 'rgb(42 122 114 / 0.15)'
    textColor: '{colors.gall-ink}'
    rounded: '{rounded.lg}'
    padding: '0 8px'
    height: '32px'
  filter-choice:
    backgroundColor: '{colors.parchment-page}'
    textColor: '{colors.gall-ink-secondary}'
    typography: '{typography.body}'
    rounded: '{rounded.lg}'
    padding: '0 12px'
    height: '36px'
  filter-chip-active:
    backgroundColor: 'rgb(42 122 114 / 0.15)'
    textColor: '{colors.gall-ink}'
    rounded: '{rounded.full}'
    padding: '0 8px 0 12px'
    height: '30px'
  filter-count:
    backgroundColor: '{colors.gilt}'
    textColor: '{colors.parchment-page}'
    rounded: '{rounded.full}'
    padding: '0 6px'
    height: '22px'
  deck-entry:
    backgroundColor: 'transparent'
    textColor: '{colors.gall-ink}'
    typography: '{typography.book-text}'
    padding: '8px 0 8px 10px'
    height: '100px'
  deck-cover:
    backgroundColor: '{colors.cloth-gold}'
    textColor: '{colors.on-desk}'
    rounded: '3px 8px 8px 3px'
    padding: '18px 16px 14px 28px'
  print-caption:
    backgroundColor: 'transparent'
    textColor: '{colors.gall-ink-muted}'
    padding: '0 2px'
  start-chip:
    backgroundColor: '{colors.parchment-page}'
    textColor: '{colors.gall-ink}'
    typography: '{typography.book-text}'
    rounded: '{rounded.full}'
    padding: '0 16px'
    height: '40px'
  pile-count:
    backgroundColor: '{colors.gilt}'
    textColor: '{colors.parchment-page}'
    rounded: '{rounded.full}'
    padding: '0 6px'
    height: '22px'
  legality-stamp:
    backgroundColor: '{colors.parchment-page}'
    textColor: '{colors.gall-ink}'
    typography: '{typography.format-tag}'
    rounded: '{rounded.sm}'
    padding: '4px 10px'
  rules-box:
    backgroundColor: '{colors.parchment-raised}'
    textColor: '{colors.gall-ink}'
    typography: '{typography.rules-text}'
    rounded: '{rounded.lg}'
    padding: '12px 14px 16px'
---

# Design System: MTG Deck Forge

Direction for every UI change. Token names and values live in
[docs/DESIGN_TOKENS.md](docs/DESIGN_TOKENS.md); this file says what they are for. Icon
suggestions and future themes are in [docs/IDENTITY_ROADMAP.md](docs/IDENTITY_ROADMAP.md).

This is a staging experiment. It records the world as built on `ux/11-grimoire-world`; the
user may still revise it. Round 8 (2026-12-04) moved the desk to green felt, replaced the
ribbons with the book's tabs, gave selection its own sea green and reworked the search and
collection screens; the sections below describe that state. The worlds before it, **Caixa de deck** (petrol band, divider tabs,
white labels), **The Forge** (ash and steel, leather band, bronze) and the older **Binder**
(cream paper, warm graphite, a serif), are gone from the app and survive only as proposed theme
options in the roadmap.

## Overview

**Creative North Star: "Grimório"**

The app is a grimoire open on a card table. Deep green felt surrounds everything in both
themes; the header lies on it with the mark and wordmark in parchment, and the book's tabs rise
from its bottom edge, the current one cut from the page itself. From `sm` up the content is the book: a
parchment page framed in a double gilt rule, lying on the desk with a deep shadow. In the deck
manager the two panes become facing pages, the contents of your decks on the darker left page
and the open deck on the right, with a gilt spine between them. Light mode is cream
parchment; dark mode is night slate, a neutral dark grey, so the book stands apart from the green
table and only what matters on it is lit.

The world answers the user's round-5 request for more colour, more game atmosphere and a
different organisation: the screens are reorganised as a book with tabs, while controls,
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

- A green felt desk around a parchment book, in both themes; light cream pages, night-slate
  pages dark.
- The book's tabs for navigation: the others are faint parchment tabs on the felt, the current
  one is the page itself in the double gilt frame, running into the page. Labels in Alegreya
  Sans 15px, mixed case.
- The deck manager has no title band (the current tab names the section). An open deck shows
  its name with its cover art soaking into the page at the right, and only Playtest, Edit
  and a More menu (view, export, version history, the contents page) beside it; with no deck
  open a slim row keeps New deck and Import/Export. **"‹ My decks"** over the deck's name closes it, a
  labelled way back in place of an "x" at the end of the actions.
- Tailwind's small steps are two pixels up (`text-xs` 14px, `text-sm` 16px), and 14px is the
  floor: nothing in the interface is set smaller. Card names read at 16px, section names at
  18px, field labels at 16px in the secondary ink.
- Lining figures everywhere: the body sets `font-feature-settings: 'lnum'`, so a 0 never reads
  as an o.
- Alegreya and Alegreya Sans have short lowercase letters, so the body sets
  `font-size-adjust: 0.5`: their x-height becomes half the font size and small text reads at
  its size. Cinzel's capitals opt out (`font-size-adjust: none`).
- The whole measure grows with the window (see The Growing Page Rule), and the reader has five text
  sizes on top of it.
- Two colours, two jobs: vermilion for actions (the primary button, adding a card), sea green
  for what is selected (a pressed filter, the open view, the chosen currency). Rubric
  red-orange for section names and links; gilt for frames, rules, counts and focus.
- Four faces: Cinzel Decorative for the wordmark, the open deck's title and the collection's
  totals, Cinzel capitals for section names, counts, format tags and panel titles, Alegreya for
  deck and card names, Alegreya Sans for the interface.
- The deck manager as a two-page spread with a gilt spine; sections ruled in gilt.

## Colors

Parchment and oak-gall ink inside, green felt outside, three tooled colours (vermilion, sea
green, gilt); every other hue belongs to mana or to status.

### Primary

- **Vermilion** (`vermilion`, the same in both themes): the action. The primary button (Edit,
  Save, Search, Next turn), the add button's hover and the plus of an owned count, with
  `on-vermilion` parchment-white text. Hover is a step deeper in light (`vermilion-deep`) and a
  step brighter in dark (`vermilion-lit`). A primary waiting for input stays vermilion at 55%
  opacity rather than turning beige. Vermilion sits near mana red, so it only ever fills
  chrome, never a pip.
- **Rubric** (`rubric` light, `rubric-bright` dark): vermilion as ink. Section names, links,
  the content-tab rule, the add button's outline and label, the open contents entry and text
  selection (`accent-soft`, the rubric at 12-15%).

### Secondary

- **Sea Green** (`select`: `sea-green` light, `sea-green-bright` dark): what is selected. A
  pressed colour or type filter, the open zone bookmark's and collection view's outline, the
  chosen currency, the advanced filters while open or set, the chips of the active filters, a
  chosen rarity or mana value, the deck list's tag filter, a card on the wishlist, the chosen
  edition in the card sheet, the open game log and the open deck's cover on the all-decks shelf. The fill is `select-soft` (15-18%), the edge
  or ring the full colour.
- **Gilt** (`gilt` light, `slate-gilt` dark): the book's tooling. The double frame round the
  book and the current tab, the spine, the rule after each section name, section counts, card
  quantities, the collection's totals, every count badge (the advanced filters' count among
  them), the format tag's border, the frame of
  a legal format's stamp, prices in the card sheet, the playtest's life and pile counts, the
  advanced filters' outline and the keyboard focus ring. In the dark theme bright gold on every
  frame left nothing standing out, so it has three strengths: figures and icons take the full one, frames,
  rules and outlines a quiet `slate-gilt-line` (`gilt-line`), and a count's ground a deep one with light
  figures (`gilt-fill`, `on-gilt`). On paper the three are the same ink.
- **Bright Gilt** (`bright-gilt`): also the desk's own accent in both themes: the ribbon in the
  brand mark, the faint edge of the inactive tabs and the current tab of the phone's bottom
  bar.

### Tertiary

- **Felt Desk** (`felt-desk` light, `felt-desk-dark` dark, `felt-edge` for its seam with the
  phone bar): the card table's green felt. The page container, the header and the bottom bar.
  Text on it is `on-desk` parchment, quieter text `on-desk-muted`. Focus on the desk is
  parchment, because the light theme's dark gilt would not reach 3:1 against the felt.
- **Worn Gilt** (`worn-gilt`, `worn-gilt-dark`): the "on" track of the effects switch, quieter
  than the gilt so a setting never outshines the work.

### Neutral

- **Parchment** (`parchment-ground` page and left page, `parchment-page` panel, modal and right
  page, `parchment-raised` input, hover and inactive bookmark, `parchment-pressed` selected):
  the light theme.
- **Night slate** (`slate-ground`, `-page`, `-raised`, `-pressed`): the dark theme, a neutral dark
  grey. It replaced a candle-lit brown the user found too amber, then a grey-green so close to the
  felt that the page and the table ran together (round 29).
  Each step reads about 1.12-1.27:1 against the next.
- **Oak-gall ink / Slate ink** (`gall-ink-*` light, `slate-ink-*` dark, parchment): primary, secondary
  and muted text. Secondary and muted sit close to the primary on purpose: small text keeps
  its contrast. Lines are the primary text at 15-22% and 27-40% alpha.
- All Tailwind grey families (gray, slate, zinc) resolve to the one parchment ramp.

### Status

- **Pass green, fail crimson, warning umber** (dark and bright pairs): valid and invalid
  decks, errors, unsaved edits and missing cards. Each always travels with a label or an icon.
  The danger role is a crimson distinct from vermilion, and carries its own icon and words.
  As ink on a dark page they are bright; as a button's ground they are deep in both themes
  (`success-fill`, `danger-fill`, `warning-fill`) under light words, so no button glows at night.

### Named Rules

**The Mana Owns the Hues Rule.** Blue, red, green, yellow and purple mean W/U/B/R/G. The chrome
never uses them as brand colour; charts draw magnitude in a gilt ramp, not blue.

**The Three Tools Rule.** The book's colours are vermilion, sea green and gilt, nothing else.
Vermilion is action: it fills only the primary button, the add button on hover and a card's
plus. Sea green is selection: a tint and an edge, never a solid fill. Gilt draws lines, counts
and focus and fills only counts.

**The Roles Not Shades Rule.** Components use the semantic roles (`surface-*`, `fg*`, `line*`,
`primary`, `accent`, `select*`, `gilt`, `chrome*`), which switch under `html.dark`. No `dark:`
pairs for colour.

## Typography

**Display Font:** Cinzel Decorative (wordmark, open deck's title, collection totals) and Cinzel
(section names, counts, format tags, panel titles), with Georgia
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
- **Tab label** (Alegreya Sans 500, 15px; the current tab bold): the book's tabs in the header.
- **Total** (Cinzel Decorative, 22px, gilt): the collection's figures, followed by their label
  in Alegreya Sans 16px.
- **Panel title** (Cinzel 600, 17px): the advanced filters panel and sheet.
- **Format tag** (Cinzel 600, 14px; 16px large): the format and its verdict.
- **Book text** (Alegreya 400): deck names in the contents and card names in the list; card
  quantities take Cinzel in gilt.
- **Body** (Alegreya Sans 400, 16px, 1.6): running text. Interface text is 16px at 500.
- **Field label** (`.form-label`, Alegreya Sans 500, 16px, secondary ink): the label over or
  beside a field, in the filters and in forms.
- **Label** (Alegreya Sans 500-600, 14px, 1.4): zone bookmarks, badges, hints, meta and small
  controls. 14px is the floor; nothing is set smaller.
- **Result count** (Alegreya italic, 16px): the search's "22 cartas", a caption in the book's
  face.
- **Minor heading** (`.rule-heading`, Cinzel 700, 16px, 0.05em, rubric, a gilt rule after it):
  the card sheet's Legality, Rulings and Related tokens, the advanced filters' groups and the
  game log's title. The deck section heading a size down.
- **Card name** (Alegreya 600, 30px): the card sheet's title, in the face the book uses for card
  names everywhere else; its type line in Alegreya italic 17px.
- **Rules text** (Alegreya 400, 17px, 1.625): a card's rules in the card sheet, in a box.
- **Life total** (Cinzel Decorative 700, 32px, gilt): the playtest's life; the turn in Cinzel
  19px rubric and the library, hand and graveyard counts in Cinzel 19px gilt beside it.

### Named Rules

**The One Heavy Rule.** Weight 700 is set in exactly one CSS rule (the display faces: titles,
the wordmark, section names and counts); `style-baseline.json` allows one heavy-weight rule
(`heavyWeights: 1`) and raising it needs a new decision here.

**The Capitals From the Face Rule.** Capitals come only from Cinzel's own letterforms, on things
that name a place in the book (wordmark, deck title, section names, counts, format
tags), lightly tracked (0.03-0.05em). No `text-transform`: the interface text is sentence case,
and `uppercase` stays at 4 (set and language codes from the game's own data).

**The Lining Figures Rule.** Cinzel, Alegreya and Alegreya Sans draw old-style figures, where
"01" reads as "OI" and a 0 as an o. The body sets `font-feature-settings: 'lnum' 1` (a feature
setting, so `tabular-nums` still adds on), every element set in a book face also sets
`lining-nums tabular-nums`, and both Cinzel faces borrow their digits from Alegreya through the
`Grimoire Figures` face (digits only, by `unicode-range`, scaled to 112%): Cinzel's own 1 has no
flag, so "Turn 1" and a section count of 1 read as a capital I.

**The 14px Floor Rule.** The smallest interface text is `text-xs` (14px; 13px until round 15,
which was still small over a long session). A new `text-[13px]` or smaller needs a decision here.

**The Growing Page Rule.** A larger window is read from farther away: the root size is 100% up to
1535px, 106.25% from 1536px, 112.5% from 1800px and 125% from 2300px, so text, controls and spacing grow
together (a card's name reads at 16, 17, 18 and 20px). It is a percentage, so the browser's own font size
still counts. Every size is written in `rem`, times `--text-k` where the reader's own choice applies: a
size in px stays behind both. The sizes in this document are the ones at 100%.

## Layout

The desk is the page container (`chrome` in both themes). The header lies on it, 56px minimum,
with the mark and wordmark left and the profile right; from `sm` (640px) the book's tabs stand
on its bottom edge, centred and absolutely placed, and the current one reaches 8px down through
the book's margin and frame into the page. Below the header, from `sm` up, the content is the
book: 4px top and 16px side and bottom margin on the desk, a 4px double gilt frame, 8px
corners, no top padding of its own. Below `sm` the page fills the screen and the tabs become
the bottom tab bar on the desk.

My decks is a two-page spread from `lg` (1024px): a contents page of 360px (400px from
`xl`, 25rem from 1600px: `--contents-page`) on the left in the ground colour, a 2px gilt spine, and the open deck on the right in the panel
colour, with no gap or card frames between them. Below `lg` the panes stack as panels. The
rail's name, search and tag filter stay pinned at the top of the contents page while the decks
scroll under them.

Search opens with one line naming the deck the results go into (see Card search). From `xl` it is
a spread too: the filters stay open on a 340px left page (colours and types, the collection,
rarity and cost, text, stats, "Clear filters" pinned at its foot) behind a 2px gilt spine, and the
right page holds a 44px field (Enter searches; there is no button), then one line with the result count, the
sort (both once something is searched) and the size picker (no caption; the group keeps its name
for screen readers); before anything is searched the picker sits at the end of the "Popular in …"
heading, so there is no line for it alone. Below `xl`, and in the editor, where the deck has that side, the filters fold
behind their button, on one row with the colours, the Type menu and that same line. Under the
tools, when the advanced panel holds any filter, a row of chips names each one, removable,
with "Clear all" at its end (at every width: on a phone it is the only place they show). Under
each card, its printing and price, then one row about the open deck (see Card search).

The collection's header holds the title, the owned / wishlist tabs standing on its rule, and the
More and View buttons, with Hide tools below `lg`. Below it, without boxes: from `sm` the totals and add by set
and number share one line, the field and its button at the end (the label and the hint kept for
screen readers, the hint also as the field's tooltip; where both do not fit, the quick add
drops under the totals; on a phone label and hint show). Then, under a strong hairline, the
tools laid out as Search's: the name search across the full width (44px, a search icon), the
colour and type filters, and one row with the advanced filters, the set and, in the grid view,
the size picker (in the filter sheet below `sm`; no longer in the View menu). Rarity lives in
the advanced panel only. From `lg` the name search and those tools are one line. Then the cards. From 1400px the five views are a segmented control in the
header, with the binder's pockets per page beside it; below, one button opens them.

Spacing runs on an 8px base (`spacing` tokens). Touch targets are at least 44px below `sm`, and the
toolbars' buttons on any touch screen.

## Elevation & Depth

Flat inside the book. In dark mode depth comes from surface steps and hairlines; in light mode
from small neutral shadows tinted with the ramp's ink (`rgb(39 28 21)`), never coloured. The one
large shadow in the world is the book lifting off the desk (`0 20px 48px -20px rgb(0 0 0 /
0.75)`), from `sm` up. Everything that floats over content (windows, menus, the command palette)
is a solid page with a hairline or gilt edge: the text under the old translucent fill showed
through the text on it.

**The No Glow Rule.** No coloured shadows, gradient text, halos or radial washes. Gilt is a line
or a numeral, never a sheen.

## Shapes

Gently rounded controls (8px buttons, 6px theme options, 12px panels, modals and chart frames,
full pills for avatars and switches). The book is an 8px-cornered page in a double rule. The
world adds two silhouettes:

- **The book tab:** 8px top corners, no bottom edge. The others are parchment at 7% on the
  felt with a faint bright-gilt edge, brightening on hover; the current one takes the page
  colour and the book's 4px double gilt frame on top and sides, and runs 8px down into the
  page so tab and page are one piece.
- **The bookmark:** a zone tab with 6px top corners rising from a rule; the open one takes the
  page colour, a sea-green outline on top and sides, its count in solid gilt, and covers the
  rule by 1px. The deck's zones and the collection's owned / wishlist views both use it.

The contents page drops card shapes: each deck is a ruled entry on a dotted hairline, the open
one tinted rubric with a solid rubric underline, its cover the entry's right 38% behind a gilt
rule. On the all-decks shelf and the opening page the deck is a bound book (see Deck cover).
Format tags are square-cornered (4px) with a
gilt border, like a stamped label, not a pill.

## Components

### Buttons

- **Shape:** gently rounded (8px), 40px tall, 36px in a tight row, 44px on phones. The edge is
  `--color-control`, seen in both themes (about 3:1).
- **Close and other signs:** one square with the same edge (`.close-button`, `.icon-button`), 36px,
  44px on a phone, in every window.
- **Fewer and more:** one plate, "− N +", minus always on the left (`.stepper`).
- **Tools over a card:** a parchment plate with a gilt edge, never coloured coins (`.card-tools`).
- **Radio, slider, toggle:** drawn by the app in sea green (`controls.css`).
- **A button's name:** every `title` is drawn by the app (`ui/Tooltips`), after 350ms under the mouse and at once
  under the keyboard's focus, with its shortcut as a keycap. The browser's own box never shows.
- **A note that asks for something** (missing cards, an invalid deck) is a 36px button with an edge and 14px
  of room at its sides, not underlined words.
- **A count on a button:** a gilt disc 1.6 times its letter, the digits in its middle (`.filter-count`).
- **The format's limit reached:** the count turns gilt and "+" steps back to 45%, still pressable.
- **Primary:** vermilion with parchment-white text in both themes. One per screen; the deck's
  Edit button is the main example. Disabled, it stays vermilion at 55% opacity.
- **Add (search results):** the card's width, 36px: a quiet page button (ink label, strong
  hairline) with a vermilion plus, since a screen of results carries a dozen; vermilion with
  white text on hover. Shift+click, or a long press on touch, adds four. Under it, "✓ In deck: N"
  in sea green, which bumps when a copy is added.
- **Done (editor):** a page button edged in 1.5px gilt, not vermilion: the search's Search is the
  screen's one primary.
- **Advanced filters:** a tool, not a tag: 1.5px gilt outline, gilt filter icon, 16px semibold
  label; sea-green tint and edge while open or while any filter is set.
- **Collection row (under a card):** "+ Owned" as a 32px parchment button with a strong
  hairline and a vermilion plus; once owned, "Owned − N +" with the count in gilt Cinzel and the
  plus a solid vermilion square. The wishlist toggle beside it is a bookmark with the word
  ("Want"), gilt at rest, sea-green tint and edge with a filled bookmark when marked. On a
  narrow card the words drop and the icons stay (a container query): "Owned" beside the
  stepper shows only on a card at least 14.5rem wide (the L and XL sizes), since at M it pushed
  the stepper's plus out of the row.
- **Wishlist:** always a bookmark, never a heart: a heart read as "like". In the grid, the card
  sheet, the checklist and the collection's wishlist tab.
- **Hover / Press:** a colour step, a press scale on every button (see Motion). Not on a button
  stretched over its row with `::after` (a deck entry's name): a transform makes it the
  `::after`'s containing block, so the press shrank the target and the tap opened nothing. No
  lift, tilt or glow.
- **Secondary / Ghost / Danger:** panel with a strong hairline; text only; fail crimson.
  Destructive actions live in menus and ask for confirmation. Colour never encodes which
  action a button runs.

### Navigation

- **Book tabs (from `sm`):** Alegreya Sans labels with their icons, always on one line; the
  current tab is the page, its icon in rubric. Focus on them is parchment.
- **Content tabs (Cards, Analysis, Notes):** folder tabs in 17px standing on a 2px gilt rule: the
  others raised parchment, the current one page-coloured in a gilt outline that opens into the
  page. The deck's zones stand at the end of the same row as quiet pills, and take the line under
  it where both do not fit (a container query at 43rem). The analysis's chapters under them are a
  segmented row, so the two levels never look alike.
- **Bottom tabs (phone):** icon over label on the felt bar; inactive in `on-desk-muted`, the
  current one bright gilt.

### Book spread (signature)

The deck manager from `lg`: contents on the left page (ruled entries, deck names in Alegreya,
format tags), the open deck on the right page. Each entry is 100px: the name (18px, two lines at
most), its colours, card count and format tag at the left, and the deck's cover, at full colour,
filling the right 38% behind a 2px gilt rule. The more-actions button waits on the cover for the
pointer or the focus, and is always there on touch, on a page-coloured ground with a hairline. A
deck without art stays text only. The whole entry opens the deck, the cover included. Below `lg`
the contents and an open deck are each a page: with no deck open the contents are the page (the
same entries, two across from `sm`) above the ways to start one; an open deck takes the page with
"‹ My decks" at its top, and the zone tabs stay pinned. "View all decks" is a rubric line underlined in
gilt, not a boxed button. The verdict and the missing cards are page notes on one line over a
single gilt rule: no fill, the verdict's lead in italics. Where the line is short the missing
cards keep to their count, then the shopping list to its arrow, so the reason is read whole; an
open one takes the full width.

Each page, each deck and its editor have an **address** (`#decks/<id>`, `#decks/<id>/edit`), so a
reload returns to the same deck. **Back undoes one step**: the window or menu on top, then the
deck, then the page before; from the editor it is Done.

With no deck open the right page is the **opening page**: the title "Open a deck" ("Start a
deck" with none yet), the three latest decks (four from 1600px) as bound books across the page's
whole width, then three ways to start (New deck, Import a list, a sample deck) as ruled entries with a
line each, and the note on where the data is kept. With no deck yet the three ways are themselves bound
books, one cloth each. Once enough would be lost (ten changes since the last backup, or three decks with
none) a gilt-edged line above that note offers to save a **backup** or be reminded in 7 days; the
settings menu always carries the last backup's date. The contents page's heading carries **New**
(secondary) and an import menu (paste a list, a file, export all), in view while a deck is open;
no toolbar runs above the spread. A **tab on the spine** (gilt-edged, 28 ×
52px) folds the contents page away and, folded, waits at the left edge to bring it back.

The **editor** is the same spread from `lg`: the search (or the deck's analysis, by a two-option
switch, with "Suggestions" at the end of its row) on the darker left page, the deck being edited
on the right, a 2px gilt spine between them, no framed panels inside. With an empty deck the
analysis says what it is waiting for and leads back to the search. Below `lg` one row of tabs, Search, Deck and Analysis, shows one at a time.
While a deck is edited, the search page opens on a dotted-ruled line naming it, with Done. A card
added that lands out of the deck page's view is pointed to by a pill at the page's foot
("↓ Counterspell", in the list's language, sea-green edge), above any toast; pressed, its row
comes into view and is lit again. The add's toast names the card as the list does and offers
Undo.

### Deck cover (signature)

A deck is a **bound book**, 3:4 (2:3 on a phone): boards in the cloth of its colour identity (one
cloth a colour, gold for several, grey for none, the same in both themes), a ribbed spine, a double
gilt frame tooled into them, and the cover art set in the board at full colour. Under the art, in
parchment and bright gilt on the cloth, the name (Cinzel 17px), its colours, size and format tag.
Pointed at, the art grows 6% inside its frame and the board opens a little (see Motion). A split
card's two halves share one picture, so a cover or a row shows the first. With no art, or offline, the board stays plain cloth.

Every cover is one card's art, cropped where the deck says. **Set cover** (the deck's menus, and the
small cover beside the name in the editor) shows the cards' art beside a preview of the three places
a cover appears, drawn by their own classes, with a **Framing** slider that moves the crop up or
down. Nothing changes until "Use this cover"; then the open deck, the list and the editor follow at
once.

### Deck shelf (all decks)

"View all decks" opens a shelf of those books: four across (three from `sm`, two on a phone), the
more-actions button on the art's corner, the open deck's ringed in sea green (2px, 5px off the
board). The search and sort stay pinned on one row at the top of the dialog, on its own page colour
over a gilt rule. A deck short of its format's size says how short ("36 of 60") here and in the
contents.

In the contents, a deck's picture takes 42% of an entry at least 132px tall. With the mouse, and always on the
open deck, **Edit · Playtest · ⋯** stand on its lower corner, over less than a quarter of it.

### Section heading (signature)

A deck section's name in rubric Cinzel capitals, a gilt hairline (55% opacity) running to the
right, and the count in gilt Cinzel at its end. Card rows under it show the quantity in gilt
Cinzel numerals and the name in Alegreya.

### Deck row

One card of the list, 52px: a stepper, "− N +" in one bordered control (32px buttons), then the name
(two lines at most), the card's art at full colour over the row's right half, masked so it is gone
before the name, and the cost on a **paper label** over it (page-coloured pill, gilt edge; a bare
red symbol was lost on a red card). A mana symbol keeps a thin ink ring on any ground. A **⋯** menu with the rest (make commander,
change printing, remove all copies in the danger role). The minus is the count's neighbour, never
the bin's. On a phone the menu's actions are in the card's sheet. Token rows keep their own
buttons. While editing on a phone the row grows with its card: the name has two whole lines, the cost and
the marks go under it, and the art is a 68px stamp at the row's end (none below 375px).

A stored deck's **commander** is a band, 124px between gilt rules: its art over the right 62%, the
name (Cinzel 24px, 19px on a phone) and type at the left, the cost label at the art's corner. While
editing it is a row like the others, with its seal.

### Zone bookmarks

A deck's zones (main deck, sideboard, maybe, tokens) as bookmarks on one row, each with its
count in a small 4px-cornered tab. A saved deck shows only the zones that hold cards; the editor
shows them all, since cards are dropped there. In the editor the deck's notes are the last bookmark, so one
row of tabs does for the page (two rows from `lg` to `xl`). Inactive bookmarks are raised parchment with secondary text;
the open one is page-coloured with a sea-green outline and its count turns solid gilt. The
collection's owned / wishlist views use the same bookmarks a size up (16px), standing on the
collection header's rule.

### Filters

The colour filters show every mana pip in its colour; the selected one takes a sea-green ring
(a tint and edge in the phone sheet). Type chips and the advanced panel's own choices use the
sea-green tint and edge when selected. Field labels are `.form-label`; the panel's title is
Cinzel 17px.

The advanced panel is in named groups, each under a minor heading: Collection, Rarity and cost,
Text, Stats; nothing folds away. Rarity and mana value are one-click choices (36px, 44px on a
phone) in a radiogroup: Any, Common, Uncommon, Rare, Mythic; 0 to 6 and 7+, the numbers in
Cinzel; picking the chosen mana value again clears it, and 7+ means seven or more. A footer
pinned to the panel's bottom (the list fades above it while more follows) holds Clear filters and Show cards (the primary), in the dropdown
and the phone sheet alike. On the screen, the active filters show as sea-green chips under the
toolbar (see Layout).

Where the row it opens from is at least 56rem wide (a container query: the Search and
Collection tabs, not the editor's search pane), the dropdown is 54rem wide in two columns, what
the card is (Collection, Rarity and cost, Stats) on the left and its Text on the right, so it
fits without scrolling. It is never wider than that row, so the editor's narrow pane no longer
cuts it off. The button shows how many filters are set as a gilt count (22px, parchment
figures, lining), announced as "2 active"; it replaces the sea-green dot.

### Card search

- **Starting points:** an empty search (no text, no filter) opens on a minor heading, "Where to
  start", over a row of 40px chips in Alegreya 16px with a 1.5px gilt edge at 70% and a gilt
  icon: the newest set (the latest paper expansion or core set released, as `e:code`), up to one
  unit of the collection's currency (most played first), and the cards owned and wished for,
  which open the collection on that view. A chip's search lands in the box as Scryfall syntax.
  On a phone the chips run in one row that scrolls sideways.
- **Browse list:** under the chips, "Popular in Commander" as a section heading with its gilt
  rule, and the cards most played in Commander (`f:commander order:edhrec`), whatever the sort.
  While browsing the toolbar shows no count and no sort; both return with the first search.
- **Printing caption:** the card's name (15px, one line), then a line between it and its Add: a small gem in the
  rarity's colour, the set code and the rarity in 14px muted ink on the left (in a narrow column the gem says the rarity alone), the price in gilt Cinzel 14px (semibold, lining figures) on the
  right, in the collection's currency. A printing with no price of its own (nearly every
  non-English one) shows the English printing's price, fetched in batches per page and marked
  as such in its tooltip; "no price" in muted ink when Scryfall has none.
- **Zoom:** a mouse resting on a result for 350ms opens it large beside the pointer (the deck
  list's floating preview); not at the XL size, not on touch, gone on the next press, and never
  over the card sheet the result opened.
- **Quick filters:** by name on the open left page. In the folded row (a tablet, a small laptop,
  the editor's search pane) the colours are pips and the types fold into one **Type ▾** chip that names what it holds ("Type: Creature", "Types: 2"),
  takes the sea-green tint while any is set, and opens a two-column list of checks that stays
  open while several are ticked.
- **Card size:** under its name, a segmented control of four cards (frame, picture, text box) that stand on
  one line and grow from 16 to 32px, never letters: "P M G GG" read as a shirt's. The same in the
  search, the collection and the deck's view options. The chosen one takes the sea-green mark (see Motion).
- **Nothing found:** the title says what was searched ("No results found for “…”"), and with filters set
  the one button searches without them. **Clear** counts every filter, colours and types included.
- **No answer from Scryfall:** one line says why (too many searches, or no connection) and counts
  down to the next try, over the cards with that name in this device's decks and collection.
- **Keyboard:** a skip link leads to the cards; the arrows walk them, Enter opens one, + and −
  change its copies in the deck. The grid is one Tab stop at a time.

The row under a result is **about the open deck only**: Add, and once the card is in the deck a
sea-green stepper, "− N in deck +", with the wishlist's bookmark at the end. How many copies are
owned is a seal on the art; the count changes in the card sheet and on the Collection page. At the
top of the page, **"Adding to"** names the deck
the card goes into on a sea-green chip whose menu switches to another recent deck ("a new deck"
when none is being edited). While one is, the line takes the sea-green tint and adds its format and
size, the autosave note, **Open deck** and **Done**; the name and the format are changed in the
editor only. The editor's own search has no such line, the deck being beside it. The card sheet's button says the same ("Add to 03 · …"). A **help
mark** beside the field opens the common Scryfall terms, each a click away from the box (hidden
on phones). The advanced panel has a **Legal in** group, the edited deck's format first, and
while a deck with a format is edited the empty search browses that format's staples ("Popular
in Modern"). The panel's button counts only its own filters, not the colour and type chips.

### Card sheet

The card's detail dialog, read like an entry in the book. Its editions are a list beside the art
(15rem, a hairline after it; the dialog widens to 72rem to hold it): a strip of its art, the set's name
(16px, two lines at most), its code and number under it and the price in gilt, with "lowest price" under the
cheapest; the chosen edition takes the sea-green tint and edge. The title is the card's name in Alegreya 30px, the type line in Alegreya italic;
the rules text sits in a raised parchment box in Alegreya 17px, with the power and toughness in
a gilt-framed Cinzel stamp on its lower right corner, as on the printed card. Rarity, set,
artist and prices are ruled entries on dotted lines, the prices in gilt. Legality is a row of
stamps: legal formats first, each in a 1.5px gilt frame on a gilt-tinted ground with a pass
check; bans and restrictions next, in their status colour and with the word; the formats it is
not legal in last, muted. Legality, Rulings and Related tokens are minor headings. Under the
art, the collection as two ruled rows: Owned with − and + (34px, 44px on a phone, the plus
vermilion, the count in gilt) and the wishlist with a labelled toggle (Add / On the list).

The editions list has **one line per printing** (set and number, the English printing's price)
in **one language chosen once for the whole list** (a select with each language's name and its
number of printings), which starts on the card's own; a header counts the printings. **Legality is lines**: "Legal in …", then "Restricted in" and "Banned in" when they
apply, then "Not legal in …" muted, each with its icon. A printing with no price of its own
shows the English printing's, marked "~" and explained.

**Previous and next** walk the list the sheet was opened from (a search, a deck, the collection),
by two 36px buttons and "2 of 28" in the footer's middle, by the arrow keys, and on a phone by a
round 44px button at each side of the art.

A **split card** opens lying down, as it is printed to be read, in a wider window: the picture is up to 38rem
across from 1180px, with the text of both halves beside it; between 640 and 1179px the picture is over the
text, its halves side by side. "Rotate card" stands it up again. The picture is the one of the
printing's own language, in its largest size.

### Playtest table

The simulator as a printed playmat on the page: the table is the ground parchment, and the
piles and the hand are zones drawn in a 1.5px dashed gilt line (60%), named in
rubric Cinzel 16px, with no fill. The battlefield is the **mat**: the deck's cover art, laid pale under a
veil of the page's own colour, inside a double gilt frame; a word on it stands on a slip of page. The hand is held as a fan: each card turns 3.5° and drops a
little more per step from the middle (both stop growing past the fourth card). The one under
the pointer or focus rises 16px **along its own tilt** and keeps the ground it left: straightened, its
edge slipped from under the pointer and the card trembled. No transition with reduced motion. The top bar
sits on a 4px double gilt rule: life in gilt Cinzel Decorative between round − and + buttons,
the turn in rubric Cinzel, the pile counts in gilt Cinzel; the tools (Log, Shortcuts,
Scry, Surveil) are labelled 36px parchment buttons with gilt icons, the open log in sea green.
Over the opening hand the table asks whether to keep it, counting its lands and spells, with
Mulligan and **Keep hand** (the primary, Next turn stepping down to secondary meanwhile); a card
played or drawn answers it too. Once the game runs, the hand's line counts the **mana available**
(untapped lands and mana artifacts, with the colours they make), and the cards it pays for stand
12px out of the fan, edged in gilt, and say so to a screen reader. The table does not tap lands by
itself, so the count follows the reader's own tapping. The bottom bar: Next turn as a 44px primary; Draw, Shuffle, Untap all and Summon token joined
into one group from `sm` (separate buttons on a phone); Mulligan and Restart quiet on the right.
Draw, Shuffle, Untap all, Summon token and Next turn show their keys (D, S, U, F, T) as small keycaps
from `sm` (U and F from `xl`), never on touch.
A **commander** waits in the command zone, beside the library: a press casts it, and it comes back by its menu from the
table, the graveyard or exile, or dropped there. The sideboard is never dealt.
The game log is a page **by turn**, the latest first and marked "now": each entry in Alegreya 16px behind
the icon of what it did, its time (24h) in the tooltip and in the copied log; a run of life changes is one entry ("Life 20 → 5 (−15)"), and a run that
comes back to where it began leaves none. Life is a **life figure** (see Motion): gilt, crimson at
5 or less, nudged by each change with the run's sum beside it. A tapped card only turns 90°;
the cards chosen in a mulligan take the sea-green edge, not an alert ring. No confetti, no
floating particles, no wash over the table.

The hand's card size follows the window's height from lg (up to 136px wide, 152px at xl), and
the fan closes up to fit the hand in the width before it scrolls. On a phone the cards stand flat: the
opening hand whole, in rows of four, and once kept a strip of 112px cards that rests on a card as it
scrolls. Below xl the log is a drawer.
The card of the hand the mouse rests on opens large over itself, clear of its neighbours and of the
actions; one on the table opens beside the pointer, and steps aside while its menu is open. **Every permanent is in sight**: up to
six share one row as large as the table holds (192px wide at most); a fuller table lays spells over
lands, a lane taking another row every eight places (a tapped card counts one and a half), and the
rows share the table's height, a land's row 65% of a spell's. Past the smallest size (64px) the
table scrolls. On touch each card on the battlefield shows one corner button (actions, the details
first in it) instead of a six-icon bar on hover. It opens with
focus on the draw pile. **Scry and surveil** ask how many with five buttons, 1 to 5, and a field for
the rest. **Create a token** offers the deck's own tokens, then the common ones, then a search by
name, so it never ends in an empty window. Instants and sorceries go to the
graveyard when played. Closing, Mulligan and Restart ask first once the game has moves. On a
phone the board scrolls above a hand drawer (at most 42% of the height), the piles are three
buttons on one line, the counts sit in one
line under the top bar ("Turn 1 · Library 53 · Hand 7 · Graveyard 0"), and the tools are named
buttons in an **Actions** sheet; scry, surveil, the log and the shortcuts leave the top bar.

### Table view

The deck laid out on the table: one pile per group of the view's "Group by", side by side and
wrapping to a new row (never scrolling sideways), each under a section heading (16px label, 17px
count). In a pile each card overlaps the one above it so only its name strip shows (a sixth of
the card); the copies are a gilt figure in a gutter beside that strip, clear of the name. A card
rises over the pile under the pointer or keyboard focus, with its legality badge and its copy
and zone controls. By mana value the piles are the curve, with the lands as the last pile;
ungrouped, the deck runs in piles of eight. It replaced zones of its own ("battle", "support",
"resources") that ignored "Group by", listed empty zones and scrolled each zone sideways.

Grouping, in every view, sorts a card by the face it is cast as, and battles have a group of
their own: "Battle — Siege // Creature — Dragon" used to land among the creatures.

### Collection totals

One line of text: each figure in gilt Cinzel Decorative (22px) followed by its label (16px,
secondary ink), a gilt middle dot between them from `sm` (CSS generated, hidden from screen
readers), the USD / EUR choice at the end. How the value is estimated is behind an (i) beside it. Replaces the three stat boxes.

Except in the binder (whose leaves are sized to fit the window whole), the totals head a **band**: under them one
bar of the worth of every copy by rarity, its key opening with what it is a share of ("Value: Mythic 62%"), and
beside them the **most valuable cards**, a thumbnail of the art with the name and the price (six from 1536px,
four from 1280px, two from 1024px). Below `lg` the cards run in one row that swipes, under the bar, and the
currency stays with the filters, which fold while the band does not. Nothing owned has a price: no band, only the
line of totals. At 1280 × 800 the first cards start 334px down.

The totals share their line with **+ Add cards** (the primary), which opens the quick add in a
sheet: its label over the field ("e.g. mh3 123"), the hint, example chips that fill the field,
and a list of this session's adds, each with Undo. The codes typed are looked up as the typing pauses
and shown with art, edition, price and the copies already owned, or as a code with no card. On a phone Add stands
beside the page's name. The tools (filters, name search, set, size) are one row, so the first cards sit about 300px down. The grid names each card and its printing
with the price under it. The **by-set** view is a shelf of tiles, one per edition: the art of its
dearest card here behind a gilt spine, the name in Alegreya, the code in Cinzel, and a gilt rule
filled to how much of the set is owned ("12 of 280 · 4%", by printing). A tile opens over the whole
row with its cards and a link that searches the missing ones, and the tiles after it fill the row it
left; the most complete sets come first once the sizes are known, by name before and offline. The
list shows each card's art (52 × 36px), its English name in small under the printed one, the collector number and the language, a stepper for the
copies and "—" for no price. The
**checklist** shows a thumbnail of each card's art, in grey while it is missing, and asks for a set: with one chosen it lists the whole set from Scryfall in collector
order, the cards still missing unticked ("1 of 384 cards of the set"); with every set it lists the
collection. The filters choose what is listed, never what counts as owned. Both views run in as
many columns as keep a name near its count (26rem each, 32rem in the checklist, where the edition shortens
before the name does). Its first mark is owned (a gilt tick; a click on an empty one adds the first
copy); the wishlist bookmark ends the row. A wished card has **Got it**, which takes it off the
wishlist and into the collection, with Undo. The **binder** is parchment leaves of 3×3 pockets
ruled by the sheet's seams, each card sleeved with its count in gilt, and a leaf turns on the rings
(see Motion). The pockets take the size that fits both leaves whole in the window (96px wide
at least); from 900px two leaves meet at the rings, shaded toward the fold.

### Format tag

A deck's format and its verdict: the format in Cinzel, then a check in pass green or, past a
hairline, the word "invalid": a cross there read as a button that removes the format. In a deck's box the
verdict takes the line below wherever the two do not fit side by side, and on a phone's covers the tag takes the
cover's margins and smaller letters (11 to 12px). In a list, and on a phone, "Moderno (Modern)" keeps to its
first name. A gilt-bordered tag in every contents entry; large beside the open deck's title, with a soft status fill and a
status border at 60%.

### Theme choice

Two small pages, Light and Dark, side by side in a radio group: each drawn the same in both
themes (parchment with ink lines and a rubric line; night slate with parchment lines), with its
name and icon under it, so the theme is seen before it is picked. The chosen page takes the
sea-green tint and edge. The effects setting stays an on/off switch with a worn-gilt track.

**Table color**, under it, is the cloth the book lies on: Green (the default), Blue, Wine or Graphite, each a
swatch with its name. It repaints the desk only (`[data-desk]`); the pages keep their parchment. The desktop's
boot cover stays green.

### Menu

The settings menu hangs from a gear on the desk (the app has no account, so no person icon).
It opens on the app's mark on a square of felt with the name in Cinzel and the version, then
three groups under minor headings at 14px: Appearance (theme, **text size** in five steps, an A
that grows from Smaller to Largest with the chosen one named beside the label, effects with a line on what they are, language, install), Your data and the table (backup, life counter), About and help (about,
keyboard help, GitHub). It never runs past the window (it scrolls inside) and closes with Escape. The About page shows the same mark. The life counter is also in the
deck's More menu and the phone's page menu. Offline, a small seal ("You're offline", the icon
alone on a phone) sits on the felt beside the gear; there is no band across the app.

On a phone the **page menu** (☰) sets its actions three to a row, a 24px icon over a short name. An open deck has
one menu, not two: its bar holds Playtest, Edit and More, so the ☰ steps aside until the deck is closed or edited.

The app **opens in the chosen theme**: a script of its own (`theme-boot.js`) reads the theme and the table
colour before the first paint, and the empty page is the desk, never a sheet of light paper.

The **command palette** (Ctrl+K) opens, with nothing typed, on the open deck's actions (Edit,
Duplicate, Compare, Version history), then the three latest decks, then the commands, each group
under its name in rubric Cinzel; languages
are offered as a change ("Switch language to English"), never the one in use. Its keyboard
cursor is a slip of parchment raised on a gilt thread. **Keyboard help** (?) lists every shortcut in
columns by where it works: everywhere, a grid of cards, a card's sheet, the playtest.

The **life counter** is the playmat: the felt, each player a parchment plaque in a double gilt
rule (a 1px gilt border and an outline 3px out), the name in rubric Cinzel, the total in gilt
Cinzel Decorative as large as the plaque allows, crimson at 5 or less, with the run's sum beside
it. The halves that add and take life have no fill: one painted under half the number split it.
Their signs are round 52-80px buttons, the commander damage steps 32px. **Draw who starts** throws a
D20 for each player, no two alike: the highest stays at full strength, with "Starts" on its plaque, and the
dice leave with the first change to the game. On a phone three or four
plaques stand two by two, every total in sight; the poison and commander counters are behind a
**Counters** button, which names those that are not zero. A player can choose one of the saved
**decks**: its cover fills the plaque, darkened, under a parchment figure, on the deck's cloth where the
art does not load; the name, the counters and the choice stand on parchment. The deck stays for the
next game. A band across the plaque says each change ("Lost 3", "Gained 2"), and a sash says who is **out
of the game** and why, or who won. With one player left a bar names the winner and writes the game in the
match log of every deck at the table.
A tap moves life by one, a press held half a second by five (a `useLongPress`, the same as the
search's Add). A player's name is a button that renames in place (24 characters at most). Under
the plaques, on the felt, a folded **History** keeps the latest eight runs ("Ana: 20 → 14 (−6)"),
newest first, saved with the game. From 1100px it stands open in a column beside the plaques, and
the totals and their signs grow with the plaque, to be read across a table.

### Open deck

The open deck's header is 262px tall (286px from `lg`) for its **cover art**, which soaks into the page: at full
colour in the corner, gone before the words at its left and the tabs under it. The name (36px, two
lines at most, 20px under 1180px), then its colours, format tag and card count; the actions stand at
its foot. On a phone (236px) the art runs across the top and the name, on one line, and the tag stand
under it. On the cover's lower corner a **plate** (parchment, gilt edge) gives the deck in figures: its
curve in small gilt bars, lands, average cost, creatures and price; it drops to lands and average below
1360px, and on a phone they are words after the count ("18 lands, average cost 1.76"). The figures
count the main deck only. In the **grid** a card type takes the width of its own cards, so small types
share a row. The header keeps its height as the cards scroll and only its last strip stays pinned (66px,
56px on a phone) with the name and the actions, so nothing jumps. Over the analysis and the notes,
and for a deck without art, it is a plain line with no picture. From 1800px the header is taller (437px at 1920) and the picture runs from the name to the page's edge: the **commander alone**, or both
side by side with a slanted cut, whatever the chosen cover; the cover itself, larger, for a deck without
one. Each picture opens its card, shows its name under the pointer and, of two, takes more room. From `sm` the deck's **notes** (its
verdict, the missing cards and, from 1400px, what they cost) stand in the header under the name, so
the cards begin higher; an opened note drops its list over the page, one at a time, closed by Escape
or a press outside. From xl the three views (**List · Piles · Grid**) are a segmented control in the
header, by name while the row stays clear of the plate and by icon after that; below, they are in More. Beside
them only Playtest, Edit (the primary) and More, and Close as an icon. **More** shows every action at once in
named groups, Delete last in the danger role under a rule; the arrows walk it and it never leaves the window.
The plate's figures are buttons: each opens its chapter of the analysis.

**Export** is one window: the seven ways out on one side (Arena, list, link, image, .dec, .deck, .json),
what leaves on the other, shown before it is copied or saved, and one button that names what it does and
turns into "Copied" under a seal. The sideboard goes under its own heading; the line at the foot counts
the zones and says when the maybeboard is left out. The **image** is a page of the book: the cover
fading into the paper, the deck's name, its curve and the whole list in three columns, with the
card's own mana symbols and the words in the app's language.

While a deck is edited, its header is two lines beside a small cover (86 × 64px, gilt edge) that
opens Set cover when pressed: the name (26px from `lg`, the full name in its
tooltip, the rename pencil beside it) with **Done** at its end, then the format, the size and the
save state ("Saved") with Playtest and More, which holds the view, the export and the version
history. On a phone the format has a line of its own, and the pinned header is one 56px line, the
height the zone tabs leave it. The save state keeps its room while it saves, so the list never jumps. The verdict is its
first reason ("62 cards short of 100", "Banned: …", the rest behind its arrow); it and the missing cards share the
next line, the curve and its figures the one after, so the list starts about 410px down at
1440 × 900. From `sm` to `lg` Done is at the end of the row of tabs, and on a phone in the page
menu, where each note is one line of its own. The list's sections run in two columns once the pane is 56rem wide (a container
query, so the editor's narrow pane keeps one) and in three from 84rem.

Round 13: a valid saved deck has no "Valid for" line (its format tag carries the check); the
verdict when invalid and the missing cards are notes between gilt rules at every width, in the
editor too. Below xl the name takes two lines at 22px instead of ending in "…". The More menu
holds every deck action (duplicate, new from it, cover, tags, compare, and delete last in the
danger role), and a deck's entry menu adds its version history. The commanders are a section
like the others (rubric name, gilt rule, count), and the zones keep to one row that scrolls.
While editing, a **curve strip** above the list shows the mana curve in gilt bars (0 to 7+),
lands with their share of the deck, average cost, creatures and instants and sorceries.

### Analysis

Part of the page, not a box: no frame around it or around its parts, which are sections under
minor headings (no icons), 32px apart across and 40px down. Figures (playable hands, average
curve, the land odds, the playout and budget numbers) are Cinzel numerals at 24px in gilt under
a gilt hairline, warnings keep their status colour; the consistency score is Cinzel Decorative
46px in gilt with a gilt ring. Charts draw in a gilt ramp (the ideal land counts and the land
bars in full gilt), in plain hairline frames, with axis labels at 14px.

The analysis is in **chapters**: Diagnosis, Sample hand, Curve and colours, Mana base, Games,
Price and rarity, one at a time under a segmented row of their names, the open one in the
sea-green tint; three to a row in the editor's narrow page; on a phone, a chooser. The sample hand is seen whole: two rows that fit the window's height (three across on a phone),
with a **verdict**: a hand to keep has two to five lands and at least two spells. The **curve** stacks
creatures under the other spells and marks the average under its axis, with the colour and type charts
beside it. The **mana base** opens on the lands of each colour: a bar in that colour for the lands that
make it, a mark where the deck asks to be, and the verdict in words ("Enough", "8 short") with the odds of
the colour in the opening hand. Symbols and lands are never drawn on one scale: 46 beside 13 made every
deck look short. The price chapter lists the five dearest cards with their art and their share of the
deck's price, beside each **rarity's** share of the cards over its share of the price, in the colours
printed on the cards.
**Games** are logged by one press on their result (I won, I lost, We drew), with Undo on the notice. Up to
five **opponents** are chips: Enter or a comma makes one, and the decks faced before are offered below; who
started and an optional note sit around it, and the latest twelve games stand as a row of round seals, each
with its result's icon. A game counts once for each deck at the table, and once a table had three or more,
the wins at each size of table are set against what chance alone would give. The Deck Doctor gives each
figure a **word** (good, watch, poor; few or many lands; a low, medium or high curve): the bounds are the
app's advice, not a rule of the game. It
sets each part of its score against its ideal ("20 lands · ideal about 15 for 36 cards"), with a
one-line **Why?** under it. In the
editor it no longer opens a window: the left pane switches between Search cards and Analysis,
beside the deck it describes, and the deck's own tabs are Cards and Notes. Figures are written
the reader's way ("1,5" and "$ 13,54" in Portuguese). Outside its cards, an open deck's header is
one line (name, format, size) and its notes on validity step aside, so the chapter starts about
290px down. The Diagnosis opens with a **verdict**: the score's ring beside one sentence, which is the number of
urgent fixes while there is any ("1 urgent fix left") and the score's word only when there is none, so a deck is
never called solid next to an urgent warning. Under it, what the score is out of and how many points the right
number of lands is worth, then each piece of
advice in ink with its reason and a link to the chapter where it is done, before the
odds it is read from. **Lands** have one target everywhere, Frank Karsten's formula on the deck's average
cost (19.59 + 1.90 × average for 60 cards, 31.42 + 3.13 × average for Commander), written out in
the Why?. Every bar carries its **value** at its end, for touch, where there is no tooltip.

### Notes

A deck's notes open as a page to write on, in Alegreya 18px, and save by themselves; **Read** shows
the same page set, with its headings and lists. Four buttons (bold, italics, heading, list) write the
marks round the words chosen, and undo takes them back.

### New deck

The new deck window lists the formats as one ruled radio list, each with its own rule beside it
("Exactly 100 cards, 1 copy of each, with a commander"); the chosen one takes the sea-green tint. From
`sm` the deck's **book** stands beside the form and takes the name and the format as they are chosen.

### Windows

Every **dropdown** is the app's own, closed and open. Closed it is one box everywhere: 40px (44px on a phone),
a quiet gilt edge, a gilt sign of what it chooses and the arrow in a cell of its own, which flips while the list is
open. The list is a page with 36px options (44px on a
phone), the chosen one in the sea-green tint with its check, group names in rubric Cinzel. The formats are
grouped by the size of deck they ask for. It is the browser's `select` drawn with `appearance: base-select`
(`select.css`), so the keyboard, the screen reader and the phone work as always; a browser that does not
have it yet (Firefox) keeps its own open list.

Every window has the same title (Cinzel 20px, its icon in gilt), the same close button, a hairline
under the title and over the buttons, and the dimmed page behind it. **Import a list** counts what it
has read as it is typed ("28 cards · 4 lines read"), opens a file, offers a sample while empty, and
imports only once there are cards. Beside the text (under it on a phone) is the list **as it was read**: how
many cards go to each place, the format the deck will have, and every line under its place, with its edition
when it names one, so a sideboard read as the main deck is seen before it is imported.

**Compare decks** sets the two covers side by side over their figures (cards, average cost, lands,
creatures, price), each with a bar from the middle, the larger in full gilt, then the cards whose counts differ and the ones only one of them runs, each on a line
with its art. **Suggestions** are whole cards with their price and "I own", filtered to all, owned or
cheap; a search that failed says so and offers to try again. **Version history** says what each version
changed ("+1 Lightning Bolt") before it is opened, and a version can be kept with a name ("before
the tournament"), its date beside it. **Tags** are chips: a comma or Enter makes one, a press
takes it off, and the ones other decks use are offered below.

### Empty and failed pages

The first visit gets a next step, not a zero: the collection says what recording cards is for, the
contents page what will be listed there, the empty deck where to begin.

An empty page, or one that failed, is a note in the book's hand, centred: the title in rubric
Cinzel 20px over a short gilt rule (64px), one line in secondary ink, then the ways on as page
buttons (the primary only where there is one obvious next step). A page that could not ask says so
and never looks empty: the search falls back to this device's cards, and a deck's tokens tell
"none found" from "not looked up yet" and "Scryfall did not answer". Over the title stands a **plate**: the
page's icon at 96px among engraved gilt rays. No icon in a grey circle, no pink error box. Inside a small
panel the note is compact: a gilt icon and a line. A page still loading is its ruled skeleton (a title block and three or four ruled lines),
shown only after 200ms.

### Motion

One curve (`--ease-out`), 200–400ms, transform and opacity (and a bar's height), named:

- **Page turn:** a change of tab brings the new page in 12px from the side of its tab (240ms);
  the tab turned to rises 5px into the page.
- **Rules drawing in:** a section's gilt rule runs out from its name (320ms) as the section
  appears; its count lands at the end (200ms, after 240ms).
- **Card entering the deck:** a card added opens its row (200ms) under a sea-green tint that
  fades (1.4s); a changed count rolls to its number; the curve's bar grows; the search's "✓ In
  deck" bumps. The rows a deck opens with do not move.
- **Life:** the plaque takes a wash of crimson or green (520ms, one for a run of presses, never a flash),
  its edge the same colour and a band with the run's sum in words (1.8s); a player who is out loses the art's
  colour under a sash (420ms). In the playtest the figure nudges 3px the way life went, and the run's sum ("−3", crimson; "+2",
  success green) stands beside it for 1.5s.
- **Dropdown:** the list unrolls from its box (220ms); a menu from its button (180ms).
- **Saved:** the check beside the save state is drawn, not swapped in (320ms).
- **Press:** a button gives under the finger (0.965, 60ms).
- **Rarity:** the gem of the chosen rarity turns once (420ms).
- **Split card:** it turns from upright to lying as its sheet opens (620ms).
- **Sliding selection:** one mark slides to the new choice (200 to 220ms, `useSlidingMark`): the
  segmented controls, the content tabs, the zones and the collection's two shelves.
- **Validity stamp:** when a deck turns legal while shown, the check is pressed on like a seal
  (380ms); closing the editor says where the deck stands ("Deck saved · legal in Modern").
- **Binder:** the leaf lifts off one side to the rings (220ms) and lands on the other (220ms) with the
  next page on its back; a single leaf, on a narrow page, only lifts or lands.
- **Opening a card:** the picture clicked grows into the sheet's (300ms).
- **Opening a deck:** the cover clicked grows into the open deck's header (560ms), then the name and
  the actions come in over it (240ms). The page takes no press meanwhile, so a press ends it. Not from
  the all-decks dialog, which stays open over the page.
- **Adding from the search:** a small copy of the card flies to "Adding to" (380ms).
- **Dealing:** a sample hand is laid down card by card (240ms each, 45ms apart).
- **Charts:** every chart draws at once (400ms).
- **Who starts:** every player's D20 rolls at once and lands on its number (1.25s); the highest is named a beat
  later.
- **Closing a deck:** its page folds like a cover into the deck's book, or its entry, on the shelf (720ms);
  a press ends it.
- **Air over the cover:** an open deck's cover has the weather of its colour: embers (red and gold), rain
  (blue), leaves (green), feathers (white), violet lights (black). The one motion that does not stop by
  itself; it goes with the header's height once the cards scroll.
- **Shuffle:** the deck comes to the middle of the table, two halves fall one over the other, and it goes back
  squared to its pile (1.7s). It takes no press.
- **Draw:** the card leaves the library face down and turns over on its way to the hand (640ms); a press ends it.
- **Match seal:** the game just logged is pressed onto the row of seals (420ms).
- **Drawn icons:** pointed at, a button's icon moves as the thing it draws (420 to 760ms): the die rolls, the
  quill writes, the book opens, the swords clash; the rest, the controls redrawn in the same hand included, only nod. On a screen with hover only.
- **Waiting:** a D20 in the round is thrown, hops, lands on its gold face (1.25s) and rests (0.85s), again and
  again, wherever the app waits for an answer. With motion off it lies on that face.
- **A card reaches the table:** a glow in its own colours behind it, once (1.1s). The one glow in the app.
- **Deck ready:** the card that makes the deck being built legal stamps a wax seal over the page, "Deck
  ready" and the format (2.6s). It takes no press, and a deck opened already legal, one only being read or
  one with no format never shows it.
- **Theme:** the new theme spreads in a circle from its switch (620ms), the page's own transitions off
  meanwhile; a press ends it.
- **Playtest cards:** a card slides from where it was to where it lands (260ms, a view transition),
  between the hand, the table and the piles; without browser support it is simply there.
- **Turn:** a new turn's name crosses the table on a parchment ribbon between gilt rules (1.3s). It
  takes no press.
- **Opening hand:** the playtest's hand comes from the library card by card (340ms each, 60ms apart). In a
  mulligan the old one turns over and goes back to it first (300ms each, 38ms apart).
- **Leaving play:** a card turns grey as it falls to the graveyard, and burns into light as it goes to
  exile (620ms).
- **Untap:** the table stands up from left to right (55ms a card), each card catching the light.
- **Search pictures:** a result settles 14px into its place as its picture arrives (320ms); one that
  fails shows its name at once.
- **Opening a book:** under the pointer a deck's board turns 26° on its spine over the page's edge
  (380ms); on a screen with hover only.
- **Cover drift:** the open deck's art falls behind the page as the cards scroll (44px over the first
  220px, a scroll timeline; without browser support it stays still).
- **Edition's rule:** how much of a set is owned draws from the left (620ms).
- **Foil:** on a rare or mythic card's sheet, a band of parchment-white light (no colour) follows
  the pointer across the card.

All of it stops with the OS's reduced motion and with the Visual effects switch
(`html[data-visual-effects='off']`). Out of the world, and gone: the Material ripple, the
playtest's confetti and floating particles (the embers of a deck's cover are the exception), the card tilt and white glare, the
rainbow foil.

### Brand mark

The forge's flame in bright gilt over an open grimoire in `currentColor` (parchment), two solid shapes on the
desk: the two words of the name. The app and PWA icons draw it on green felt (`resources/icon.svg`), and the
playtest's card back carries it on its dark sleeve (`src/assets/card-back.svg`): the three change together.

### Icons

Every noun has a **drawing of its own** (`src/components/icons/`), cut like the symbols printed on a card: a
solid shape in the text's colour, few parts, one of them in gilt (`--glyph-gilt`), 24px square. The common ones
(the bin, the pencil, the gear, the warning) are in the same hand and keep the shape everybody knows. Only the
strokes that are no object stay Lucide's (the cross, the plain arrows and chevrons, + and −, the check), drawn 2.7 wide
to weigh the same; undo, start again, exile, a list and an outside link are ours. A **gem** cut out of the shape marks
what is a card or belongs to one, and an arrow has a barbed head.
The gilt is about 2.4:1 on the page, so it never says anything alone: a drawing always travels with a label or an
accessible name, takes no mana colour and copies no mark of Wizards of the Coast.

**One drawing, one job:** the quill is Notes and the pencil is Edit; the crystal ball is Scry and the eye is
Surveil; a card with an arrow is tapping and untapping. The **D20** is a true icosahedron seen from above, its
upper face in gold.

**Drawn for its size:** most icons are seen at 16 to 18px, so no part and no gap of a drawing is thinner than about
1.5 units of its 24, it fills the square from 2 to 22, and its weight matches its neighbours'. The D20 of a button
keeps the gold face and three edges; the die that rolls keeps its ten faces. A menu's actions carry a larger drawing
(1.375em) and draw their focus ring inside, since a scrolling list clips what goes past its edge.

**A notice is known by its outline**, not by its colour: a scalloped seal for done, a diamond for an error, a burst for
urgent, a triangle for care, a disc for information, a bare question mark for help. The analysis keeps its plain bars.

**An empty page has an engraving** (`Engraving`, `engravings.ts`), not the small icon enlarged: the same object, hatched
on its shadow side, in front of the engraver's rays.

Each **card type** has its seal (`TypeEmblem`) beside its name, dark on a gold disc (6.8:1) as a mana symbol is on
its own: over a group of the deck and in the search's type filters.

## Do's and Don'ts

### Do:

- **Do** take every colour from a role token; raw shades only inside `variables.css`.
- **Do** use the 700 weight only through the one display rule: titles, the wordmark, section
  names and counts.
- **Do** set lining figures on every element in a book face, and keep Cinzel Decorative's
  digits on `Grimoire Figures`.
- **Do** show a deck's format and legality with the format tag, wherever a deck is listed or
  opened.
- **Do** move between sections with the book's tabs and between zones and collection views
  with bookmarks; head deck sections with a rubric name, a gilt rule and a gilt count.
- **Do** call a Magic set an edition and a card's versions printings where the language has both
  words (pt and es): "collection" is only the reader's own cards.
- **Do** keep one curve (`--ease-out`), short durations and named transitions; loops are for
  live state only.
- **Do** mark selection with the sea-green tint and edge (`select-soft`, `select`), and keep
  vermilion for actions.
- **Do** give every interactive element `:focus-visible` (gilt on the page, parchment on the
  desk), and keep text roles at WCAG AA in both themes.

### Don't:

- **Don't** use W/U/B/R/G hues for chrome, brand or chart series that are not colour identity.
- **Don't** fill a surface with vermilion other than the primary button, the add button's hover
  and a card's plus; selected states use the sea-green tint and edge.
- **Don't** set interface text below 14px.
- **Don't** set any weight above 600 outside the display rule.
- **Don't** use `text-transform` capitals or tracking on interface text; capitals come from
  Cinzel, on names of places in the book, and no kickers or eyebrow labels.
- **Don't** frame panels or deck entries as cards inside the spread's pages; on the book they
  are ruled entries and page notes.
- **Don't** add `transition: all`, coloured shadows, glows (but the one behind a card reaching the table) or
  gradient text.
- **Don't** use Wizards of the Coast trademarks or licensed fonts.
- **Don't** put a heart on the wishlist or collection controls on a card's art; the wishlist is
  a bookmark, and the controls sit in the row under the card.

### Known open items

- Two selection controls drawn over card art still use a solid vermilion fill: the main-zone
  toggle in the card hover menu (`CardItemHoverControls`) and the playmat card's zone button
  (`DeckStackPlaymatCard`). Every other selected state uses the sea-green tint, the view, group
  and sort toggles and the phone editor's Search / Deck switch included since round 13.
- The active filter chips show on the search screen only; the collection's own filters still
  show their state only on the Advanced filters button.
- `--chart-mana-*` in light keeps two pairs under ΔE 8 for tritanopia, the rarest colour blindness;
  the mana symbols beside the bars carry the difference.
- Alegreya Sans has no 600 weight, so `font-semibold` interface text renders at 700.

## Checks

- `yarn style:check` counts the signals above against ceilings in
  `scripts/style-baseline.json` that only go down. The world holds `heavyWeights` at 1 (the
  single display-weight rule for the Cinzel faces) and `uppercase` at 1 (language codes; the
  editions list and the by-set view set their codes in Cinzel). Raising either needs a new
  decision here.
- `yarn test:e2e:visual` captures the main screens in light and dark, desktop and phone, into
  `visual-results/` for review by eye.
- `e2e/contrast.spec.ts` keeps text roles at WCAG AA in both themes; the Grimório build passes
  it.
