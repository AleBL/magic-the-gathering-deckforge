---
name: MTG Deck Forge
description: A smith's bench for building, testing and keeping Magic decks, offline first.
colors:
  ash-paper: '#ebe9e4'
  ash-panel: '#f8f7f4'
  ash-raised: '#e2dfd9'
  ash-pressed: '#d7d3cb'
  iron-ink: '#1e2023'
  iron-secondary: '#43464b'
  iron-muted: '#55585d'
  steel-ground: '#303236'
  steel-panel: '#393c40'
  steel-raised: '#43464b'
  steel-pressed: '#4c5055'
  soapstone: '#f2f0e9'
  soapstone-secondary: '#d6d3ca'
  soapstone-muted: '#c5c2b9'
  leather: '#5a412f'
  leather-edge: '#45311f'
  on-leather: '#f6f1e8'
  on-leather-muted: '#e3d3bf'
  spark-bronze: '#dcaa6e'
  bronze: '#80512a'
  bronze-deep: '#6b4322'
  on-bronze: '#ffffff'
  bronze-bright: '#e2b47b'
  bronze-bright-hover: '#eac393'
  on-bronze-bright: '#241a11'
  switch-bronze: '#9a6c3e'
  switch-bronze-dark: '#8a6a46'
  pass-green: '#21653f'
  pass-green-bright: '#8fdcae'
  fail-red: '#a3231b'
  fail-red-bright: '#f9ada2'
  warning-amber: '#7c4c0a'
  warning-amber-bright: '#efbf6c'
typography:
  display:
    fontFamily: 'Big Shoulders Display Variable, Arial Narrow, ui-sans-serif, sans-serif'
    fontSize: '2.375rem'
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: '0.01em'
  headline:
    fontFamily: 'Big Shoulders Display Variable, Arial Narrow, ui-sans-serif, sans-serif'
    fontSize: '1.375rem'
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: '0.01em'
  title:
    fontFamily: 'Big Shoulders Display Variable, Arial Narrow, ui-sans-serif, sans-serif'
    fontSize: '1.5rem'
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: '0.01em'
  stamp:
    fontFamily: 'Big Shoulders Display Variable, Arial Narrow, ui-sans-serif, sans-serif'
    fontSize: '0.8125rem'
    fontWeight: 800
    lineHeight: 1.3
    letterSpacing: '0.03em'
  count:
    fontFamily: 'Big Shoulders Display Variable, Arial Narrow, ui-sans-serif, sans-serif'
    fontSize: '1rem'
    fontWeight: 800
    lineHeight: 1
    letterSpacing: '0.01em'
  body:
    fontFamily: 'Atkinson Hyperlegible Next Variable, ui-sans-serif, system-ui, sans-serif'
    fontSize: '0.9375rem'
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: 'Atkinson Hyperlegible Next Variable, ui-sans-serif, system-ui, sans-serif'
    fontSize: '0.75rem'
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: '0.02em'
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
    backgroundColor: '{colors.bronze}'
    textColor: '{colors.on-bronze}'
    typography: '{typography.label}'
    rounded: '{rounded.lg}'
    padding: '8px 16px'
  button-primary-hover:
    backgroundColor: '{colors.bronze-deep}'
    textColor: '{colors.on-bronze}'
  button-secondary:
    backgroundColor: '{colors.ash-panel}'
    textColor: '{colors.iron-ink}'
    rounded: '{rounded.lg}'
    padding: '8px 16px'
  button-ghost:
    textColor: '{colors.iron-secondary}'
    rounded: '{rounded.lg}'
    padding: '8px 16px'
  button-danger:
    backgroundColor: '{colors.fail-red}'
    textColor: '{colors.on-bronze}'
    rounded: '{rounded.lg}'
    padding: '8px 16px'
  header-band:
    backgroundColor: '{colors.leather}'
    textColor: '{colors.on-leather}'
    height: '64px'
  tab-header:
    textColor: '{colors.on-leather-muted}'
    rounded: '{rounded.md}'
    padding: '8px 16px'
  tab-header-active:
    textColor: '{colors.on-leather}'
  format-stamp-pass:
    textColor: '{colors.pass-green}'
    typography: '{typography.stamp}'
    padding: '0 4px'
  format-stamp-fail:
    textColor: '{colors.fail-red}'
    typography: '{typography.stamp}'
    padding: '0 4px'
  hand-count:
    textColor: '{colors.bronze}'
    typography: '{typography.count}'
    height: '32px'
  theme-choice:
    backgroundColor: '{colors.ash-raised}'
    textColor: '{colors.iron-secondary}'
    rounded: '{rounded.lg}'
    padding: '2px'
  theme-choice-selected:
    backgroundColor: '{colors.ash-panel}'
    textColor: '{colors.iron-ink}'
    rounded: '{rounded.md}'
    padding: '4px 10px'
---

# Design System: MTG Deck Forge

Direction for every UI change. Token names and values live in
[docs/DESIGN_TOKENS.md](docs/DESIGN_TOKENS.md); this file says what they are for. Icon
suggestions and future themes are in [docs/IDENTITY_ROADMAP.md](docs/IDENTITY_ROADMAP.md).

This is a staging experiment. It records the world as built on `ux/09-forge-world`; the
user may still revise it. The previous world (game table and binder: cream paper, warm
graphite, Inter and a serif) is gone from the app and survives only as the proposed
**Binder** theme in the roadmap.

## Overview

**Creative North Star: "The Forge"**

A deck is work on the smith's bench: marked in soapstone while it is shaped, stamped when it
passes. The dark theme is mid-grey mill-scale steel, lit rather than black, with panels one
step up. The light theme is ash paper with iron ink. A leather band carries the header in
both themes, bronze is the brand, and soapstone is the colour of text on steel and of every
hand mark.

The screens stay in Operate mode: standard layout, navigation and controls. The world lives
in four places only: the condensed display face, the format stamp, the drawn underline under
the current tab, and the ring around a section's count. Card art still leads wherever a card
is shown, and mana colours still mean colour identity and nothing else.

Provenance: replaced an un-seeded incumbent; seed `seed:6665d7e8d84691ec`, code-led,
degraded roll with no catalog challengers.

**Direction:**

- **Product.** A workbench to build, test and keep Magic decks and a collection, offline
  first, in three locales, for players who build their own lists.
- **Character.** Exact, worked by hand, easy to read.
- **Moments.** (1) Card art. (2) The format stamp on every deck. (3) One main chart per
  analysis screen.

**Key Characteristics:**

- Steel and ash neutrals, one ramp, three text roles.
- Leather header band, the same in both themes.
- Bronze for the primary action, selection and focus.
- Big Shoulders Display at weight 800 for titles, counts and stamps; Atkinson Hyperlegible
  Next for everything that is read.
- Format and legality struck as punch stamps; soapstone hand marks for "current".

## Colors

Neutral steel and ash, one leather band, one bronze accent; every other hue belongs to mana
or to status.

### Primary

- **Bronze** (`bronze` light, `bronze-bright` dark): the primary button (Edit, Save), the
  selected state, links, keyboard focus and the ring around section counts. Dark bronze on
  ash, bright bronze on steel, with dark text on the bright one.
- **Spark Bronze** (`spark-bronze`): bronze on the leather band, whatever the theme. Only the
  spark in the brand mark uses it today.
- **Switch Bronze** (`switch-bronze`, `switch-bronze-dark`): the "on" track of the effects
  switch. Quieter than the accent, so a setting never outshines the work.

### Secondary

- **Leather** (`leather`, edge `leather-edge`): the header band and the app icon's ground.
  Text on it is `on-leather` soapstone and `on-leather-muted` for inactive tabs. Focus on
  the band is soapstone, because dark bronze would not reach 3:1 against leather.

### Neutral

- **Ash** (`ash-paper` page, `ash-panel` card and modal, `ash-raised` input and hover,
  `ash-pressed` selected): the light theme.
- **Steel** (`steel-ground`, `steel-panel`, `steel-raised`, `steel-pressed`): the dark
  theme. Each step reads about 1.16:1 against the next.
- **Iron ink / Soapstone** (`iron-*` light, `soapstone-*` dark): primary, secondary and
  muted text. Lines are the primary text at 12-13% and 22% alpha.
- All Tailwind grey families (gray, slate, zinc) resolve to this one ramp.

### Status

- **Pass green, fail red, warning amber** (dark and bright pairs): valid and invalid
  decks, errors, unsaved edits. Each always travels with a label, an icon or a stamp.

### Named Rules

**The Mana Owns the Hues Rule.** Blue, red, green, yellow and purple mean W/U/B/R/G. The
chrome never uses them as brand colour; charts draw magnitude in steel, not blue.

**The One Band Rule.** The leather band is the only stretch of colour the chrome owns. Panels,
menus and modals are steel or ash surfaces, even the profile menu that hangs from the band.

**The Roles Not Shades Rule.** Components use the semantic roles (`surface-*`, `fg*`, `line*`,
`primary`, `accent`), which switch under `html.dark`. No `dark:` pairs for neutrals.

## Typography

**Display Font:** Big Shoulders Display (with Arial Narrow)
**Body Font:** Atkinson Hyperlegible Next (with system-ui)

**Character:** A condensed, heavy stamped voice for names and numbers over a face drawn for
legibility, so card names, counts and rules text stay easy at small sizes. Both are
self-hosted through Fontsource for offline use; neither is a licensed or WotC face.

### Hierarchy

- **Display** (800, 28px phone / 38px desktop, 1.05): the open deck's title. It outranks the
  page title above it.
- **Title** (800, 24px): page, panel and modal titles, and the wordmark on the band (26px).
- **Headline** (800, 22px): a deck's section names (Creatures, Lands), over a hairline.
- **Count** (800, 16px): a section's card count inside its hand-drawn ring.
- **Stamp** (800, 13px, uppercase, 0.03em; 18px when large): the format stamp only.
- **Body** (400, 15px, 1.6): running text. Interface text is 14px at 500.
- **Label** (500, 12px, 1.4): meta, captions, small controls.

### Named Rules

**The Weight Travels With the Face Rule.** Weight 800 belongs to the display face and is set
in exactly one CSS rule; Atkinson stays at 400, 500 and 600. `style-baseline.json` allows one
heavy-weight rule (`heavyWeights: 1`) for this reason.

**The One Stamp of Capitals Rule.** Sentence case everywhere. Capitals appear on the format
stamp and on set codes from the game's own data, nowhere else (`uppercase: 5`). Display text
is never used for running text.

**The Tabular Numbers Rule.** `body` sets `tabular-nums`, so counts, prices and life totals
do not jitter as they change.

## Layout

Standard app layout, unchanged by the world: a sticky 64px header band with brand left, three
tabs centre, profile right; a bottom tab bar below `sm` (640px). My decks is a deck rail on
the left and the open deck on the right; Search is a field, a filter row and the card grid.
Spacing runs on an 8px base (`spacing` tokens). Touch targets are at least 44px below `sm`.

## Elevation & Depth

Flat by default. In dark mode depth comes from surface steps and hairlines; in light mode
from small neutral shadows tinted with the darkest steel (`rgb(30 32 35)`), never coloured.
The header band casts one soft shadow (`0 2px 8px -2px rgb(30 32 35 / 0.3)`) and has a 2px
darker leather edge. Glass (16px blur, fill near 0.9) is for things that float over content:
the command palette and menus. Modals and panels are solid.

**The No Glow Rule.** No coloured shadows, gradient text, halos or radial washes.

## Shapes

Gently rounded controls (8px buttons, 6px tabs, 12px modals and chart frames, full circles
for avatars and switches). The world adds two hand-made shapes, both drawn once as SVG masks
in `variables.css` and painted with `currentColor` or a role so they follow the theme:

- **Underline mark** (`--mark-underline`): a slightly wavy soapstone stroke under the current
  header tab, the current bottom tab and the current deck tab (bronze on surfaces).
- **Ring mark** (`--mark-ring`): an open, hand-drawn circle around a section count, at 80%.

The format stamp is the one deliberately irregular box: a 1.5px border (2px large), corners
of 3, 5, 4 and 6px, turned -2.5 degrees (-3 large), as a hand-held punch lands.

**The Drawn Once Rule.** Hand marks are defined only as the two mask tokens. Components place
them; they never draw new ones.

## Components

### Buttons

- **Shape:** gently rounded (8px), 44px minimum height on phones.
- **Primary:** bronze with white text in light, bright bronze with dark text in dark. One per
  screen; the deck's Edit button is the main example.
- **Hover / Press:** a colour step (`bronze-deep`), a 0.98 press scale. No lift or glow.
- **Secondary / Ghost / Danger:** surface with a strong hairline; text only; fail red.
  Destructive actions live in menus and ask for confirmation. Colour never encodes which
  action a button runs.

### Navigation

- **Header tabs:** muted soapstone text on leather, full soapstone on hover and when current.
  The current tab carries the underline mark, drawn in left to right once (320ms, the one
  curve). Focus on the band is a soapstone ring.
- **Deck tabs:** text tabs on a hairline; the current one takes ink and a bronze underline mark.
- **Bottom tabs (phone):** same mark, bronze, narrower.

### Theme choice

Two named options, Light and Dark, in a small radio group in the profile menu, so the theme is
read rather than inferred from a track colour. The selected option is a panel surface with a
faint shadow. The effects setting stays an on/off switch with a quiet bronze track.

### Format Stamp (signature)

A deck's format struck like a maker's stamp, in pass green or fail red, with a check or cross
inside and a label naming the verdict, so it never rests on colour alone. Small in every
library row, large beside the open deck's title.

### Section heading and hand count

A deck section's name in the headline face over a hairline, with its count in bronze inside
the ring mark at the right.

### Brand mark

A card standing on an anvil with a bronze spark, in `currentColor` on the band. It replaced
the Planeswalker symbol; the same shapes are the app and PWA icons.

## Do's and Don'ts

### Do:

- **Do** take every colour from a role token; raw shades only inside `variables.css`.
- **Do** put the display face only on titles, section names, counts, the wordmark and stamps.
- **Do** show a deck's format and legality with the format stamp, wherever a deck is listed
  or opened.
- **Do** mark "current" with the underline mark and a section's count with the ring mark.
- **Do** keep one curve (`--ease-out`), short durations and named transitions. The underline
  draw-in is the world's one authored motion; it stops under `prefers-reduced-motion` and the
  in-app effects toggle. Loops only for live state.
- **Do** give every interactive element `:focus-visible`, and keep text roles at WCAG AA in
  both themes.

### Don't:

- **Don't** use W/U/B/R/G hues for chrome, brand or chart series that are not colour identity.
- **Don't** set Atkinson above 600, or use any weight above 600 outside the display rule.
- **Don't** add capitals or tracking beyond the stamp's 0.03em; no kickers or eyebrow labels.
- **Don't** put colour anywhere in the chrome except the leather band and bronze.
- **Don't** add `transition: all`, coloured shadows, glows or gradient text.
- **Don't** use Wizards of the Coast trademarks or licensed fonts.

## Checks

- `yarn style:check` counts the signals above against ceilings in
  `scripts/style-baseline.json` that only go down. The world raised two on purpose:
  `heavyWeights` 0 to 1 (the single display-weight rule) and `uppercase` 4 to 5 (the format
  stamp). Raising them again needs a new decision here.
- `yarn test:e2e:visual` captures the main screens in light and dark, desktop and phone, into
  `visual-results/` for review by eye.
- `e2e/contrast.spec.ts` keeps text roles at WCAG AA in both themes; the Forge build passes it.
