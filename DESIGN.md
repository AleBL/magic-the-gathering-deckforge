---
name: MTG Deck Forge
description: A deck box and binder for building, testing and keeping Magic decks, offline first.
colors:
  sleeve-ground: '#eef1f1'
  sleeve-panel: '#ffffff'
  sleeve-raised: '#e5eaea'
  sleeve-pressed: '#d9e0e0'
  box-ink: '#1b2426'
  box-ink-secondary: '#43504f'
  box-ink-muted: '#53605f'
  teal-steel-ground: '#2b3233'
  teal-steel-panel: '#343c3d'
  teal-steel-raised: '#3e4748'
  teal-steel-pressed: '#475152'
  frost: '#edf2f1'
  frost-secondary: '#cbd6d4'
  frost-muted: '#b9c5c3'
  petrol-band: '#0f5c5c'
  petrol-band-dark: '#0c4a4a'
  on-band: '#ffffff'
  on-band-muted: '#cfe6e4'
  on-band-muted-dark: '#c5e2df'
  peach-spark: '#ffd9a8'
  label-strip: '#ffffff'
  on-label-strip: '#1b2426'
  deck-teal: '#0d6767'
  deck-teal-deep: '#0a5252'
  on-deck-teal: '#ffffff'
  aqua-teal: '#6fd0c9'
  aqua-teal-hover: '#8ddbd5'
  on-aqua-teal: '#0b2a2a'
  switch-teal: '#4f8f8c'
  switch-teal-dark: '#3f7d7a'
  pass-green: '#2f6b1f'
  pass-green-bright: '#a6dc8f'
  fail-red: '#a3231b'
  fail-red-bright: '#f9ada2'
  warning-amber: '#7c4c0a'
  warning-amber-bright: '#efbf6c'
typography:
  display:
    fontFamily: 'Rubik Variable, ui-sans-serif, system-ui, sans-serif'
    fontSize: '2.125rem'
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: '-0.01em'
  title:
    fontFamily: 'Rubik Variable, ui-sans-serif, system-ui, sans-serif'
    fontSize: '1.25rem'
    fontWeight: 700
    lineHeight: 1.25
  section-label:
    fontFamily: 'Rubik Variable, ui-sans-serif, system-ui, sans-serif'
    fontSize: '1.125rem'
    fontWeight: 700
    lineHeight: 1.375
  count:
    fontFamily: 'Rubik Variable, ui-sans-serif, system-ui, sans-serif'
    fontSize: '0.875rem'
    fontWeight: 700
    lineHeight: 1
  body:
    fontFamily: 'Rubik Variable, ui-sans-serif, system-ui, sans-serif'
    fontSize: '0.9375rem'
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: 'Rubik Variable, ui-sans-serif, system-ui, sans-serif'
    fontSize: '0.75rem'
    fontWeight: 600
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
    backgroundColor: '{colors.deck-teal}'
    textColor: '{colors.on-deck-teal}'
    rounded: '{rounded.lg}'
    padding: '8px 16px'
  button-primary-hover:
    backgroundColor: '{colors.deck-teal-deep}'
    textColor: '{colors.on-deck-teal}'
  button-secondary:
    backgroundColor: '{colors.sleeve-panel}'
    textColor: '{colors.box-ink}'
    rounded: '{rounded.lg}'
    padding: '8px 16px'
  button-ghost:
    textColor: '{colors.box-ink-secondary}'
    rounded: '{rounded.lg}'
    padding: '8px 16px'
  button-danger:
    backgroundColor: '{colors.fail-red}'
    textColor: '{colors.on-deck-teal}'
    rounded: '{rounded.lg}'
    padding: '8px 16px'
  header-band:
    backgroundColor: '{colors.petrol-band}'
    textColor: '{colors.on-band}'
    height: '64px'
  tab-header:
    textColor: '{colors.on-band-muted}'
    rounded: '{rounded.xl}'
    padding: '10px 20px 12px'
  tab-header-active:
    backgroundColor: '{colors.sleeve-ground}'
    textColor: '{colors.box-ink}'
  zone-divider:
    backgroundColor: '{colors.sleeve-raised}'
    textColor: '{colors.box-ink-secondary}'
    typography: '{typography.label}'
    rounded: '{rounded.xl}'
    padding: '8px 14px'
  zone-divider-active:
    backgroundColor: '{colors.sleeve-panel}'
    textColor: '{colors.box-ink}'
  section-label:
    backgroundColor: '{colors.label-strip}'
    textColor: '{colors.on-label-strip}'
    typography: '{typography.section-label}'
    rounded: '{rounded.md}'
    padding: '2px 12px'
  section-count:
    backgroundColor: '{colors.deck-teal}'
    textColor: '{colors.on-deck-teal}'
    typography: '{typography.count}'
    rounded: '{rounded.full}'
    height: '28px'
    padding: '0 10px'
  format-chip:
    backgroundColor: '{colors.sleeve-raised}'
    textColor: '{colors.box-ink}'
    typography: '{typography.label}'
    rounded: '{rounded.full}'
    padding: '1px 8px'
  theme-choice:
    backgroundColor: '{colors.sleeve-raised}'
    textColor: '{colors.box-ink-secondary}'
    rounded: '{rounded.lg}'
    padding: '2px'
  theme-choice-selected:
    backgroundColor: '{colors.sleeve-panel}'
    textColor: '{colors.box-ink}'
    rounded: '{rounded.md}'
    padding: '4px 10px'
---

# Design System: MTG Deck Forge

Direction for every UI change. Token names and values live in
[docs/DESIGN_TOKENS.md](docs/DESIGN_TOKENS.md); this file says what they are for. Icon
suggestions and future themes are in [docs/IDENTITY_ROADMAP.md](docs/IDENTITY_ROADMAP.md).

This is a staging experiment. It records the world as built on `ux/10-deckbox-world`; the
user may still revise it. The two worlds before it, **The Forge** (ash and steel, leather band,
bronze, punch stamps) and the older **Binder** (cream paper, warm graphite, Inter and a serif),
are gone from the app and survive only as proposed theme options in the roadmap.

## Overview

**Creative North Star: "Caixa de deck"**

The app is a player's deck box and binder. Outside is matte petrol-teal plastic: the header
band, the same in both themes. Inside, divider tabs move you between sections and between a
deck's zones, and white write-on labels, stuck on a touch off level by hand, name what is in
each section. The light theme is pale binder-sleeve grey with white panels; the dark theme is
a cool teal-tinted steel, lit rather than black, with panels one step up.

The screens stay in Operate mode: standard layout, navigation and controls. The world lives in
four places only: the divider tabs (header and deck zones), the white section labels, the teal
count pills, and the format chip. Card art still leads wherever a card is shown, and mana
colours still mean colour identity and nothing else.

Provenance: replacement of The Forge (itself replacing an un-seeded incumbent), round 2 of a
degraded roll (no catalog challengers), re-roll 1 of `seed:6665d7e8d84691ec`, chosen by the
user from four sketches, code-led.

**Direction:**

- **Product.** A workbench to build, test and keep Magic decks and a collection, offline
  first, in three locales, for players who build their own lists.
- **Character.** Organised, sturdy, friendly to the hand, easy to read.
- **Moments.** (1) Card art. (2) The format chip on every deck. (3) One main chart per
  analysis screen.

**Key Characteristics:**

- One cool grey-teal neutral ramp, three text roles, light and dark.
- Petrol-teal header band in both themes, with white text and a peach spark in the mark.
- Teal for the primary action, selection, count pills and focus.
- Rubik for everything; titles, section labels and counts at 700.
- Divider tabs for navigation and deck zones; white label strips for section names.

## Colors

Cool grey-teal neutrals, one petrol band, one teal accent; every other hue belongs to mana or
to status.

### Primary

- **Deck Teal** (`deck-teal` light, `aqua-teal` dark): the primary button (Edit, Save), the
  selected state, links, keyboard focus, the content-tab rule and the count pills. Deep teal
  with white text on the light grounds; bright aqua teal with dark text (`on-aqua-teal`) on
  the dark ones. Teal sits between two mana hues and is only ever chrome, never a mana pip.
- **Switch Teal** (`switch-teal`, `switch-teal-dark`): the "on" track of the effects switch.
  Quieter than the accent, so a setting never outshines the work.

### Secondary

- **Petrol Band** (`petrol-band` light, one shade deeper `petrol-band-dark` in dark): the
  header band. Text on it is white (`on-band`); inactive tabs are `on-band-muted`. Focus on
  the band is white, because the light theme's deep teal would not reach 3:1 against it.
- **Peach Spark** (`peach-spark`): the band's own accent, whatever the theme. Only the spark in
  the brand mark uses it.
- **Label Strip** (`label-strip` with `on-label-strip` ink): the white write-on label, the same
  in both themes, like a real sticker on a divider.

### Neutral

- **Sleeve grey** (`sleeve-ground` page, `sleeve-panel` card and modal, `sleeve-raised` input,
  hover and inactive zone tab, `sleeve-pressed` selected): the light theme.
- **Teal steel** (`teal-steel-ground`, `-panel`, `-raised`, `-pressed`): the dark theme. Each
  step reads about 1.16-1.18:1 against the next.
- **Box ink / Frost** (`box-ink-*` light, `frost-*` dark): primary, secondary and muted text.
  Lines are the primary text at 12-13% and 24% alpha.
- All Tailwind grey families (gray, slate, zinc) resolve to this one ramp.

### Status

- **Pass green, fail red, warning amber** (dark and bright pairs): valid and invalid decks,
  errors, unsaved edits. Each always travels with a label or an icon.

### Named Rules

**The Mana Owns the Hues Rule.** Blue, red, green, yellow and purple mean W/U/B/R/G. The chrome
never uses them as brand colour; charts draw magnitude in the neutral ramp, not blue.

**The One Box Rule.** The petrol band is the only stretch of colour the chrome owns. Panels,
menus and modals are neutral surfaces, even the profile menu that hangs from the band.

**The Roles Not Shades Rule.** Components use the semantic roles (`surface-*`, `fg*`, `line*`,
`primary`, `accent`, `chrome`, `strip`), which switch under `html.dark`. No `dark:` pairs for
neutrals.

## Typography

**Display Font:** Rubik (with system-ui)
**Body Font:** Rubik (with system-ui)

**Character:** One family. Rubik's rounded corners on a sturdy grotesk read like the moulded
lettering on a deck box; at 400-600 it stays plain and legible for card names, counts and
rules text. Self-hosted through `@fontsource-variable/rubik` for offline use; not a licensed
or WotC face.

### Hierarchy

- **Display** (700, 26px phone / 34px desktop, 1.1, -0.01em): the open deck's title. It
  outranks the page title above it.
- **Title** (700, 20px; 24px in the card detail): page, panel and modal titles, and the
  wordmark on the band (22px).
- **Section label** (700, 18px, 1.375): a deck section's name on its white label strip.
- **Count** (700, 14px, 1): a section's card count on its teal pill.
- **Body** (400, 15px, 1.6): running text. Interface text is 14px at 500.
- **Label** (600, 12px, 1.4): format chips, zone dividers, meta and small controls.

### Named Rules

**The One Heavy Rule.** Weight 700 is set in exactly one CSS rule (titles, the wordmark,
section labels and counts); everything else stays at 400, 500 or 600. `style-baseline.json`
allows one heavy-weight rule (`heavyWeights: 1`) for this reason, and raising it needs a new
decision here.

**The Sentence Case Rule.** Sentence case everywhere, untracked. Capitals appear only on set
and language codes from the game's own data (`uppercase: 4`). Display weight is never used for
running text.

**The Tabular Numbers Rule.** `body` sets `tabular-nums`, so counts, prices and life totals do
not jitter as they change.

## Layout

Standard app layout, unchanged by the world: a sticky header band (64px minimum) with brand
left, three divider tabs centre standing on the band's lower edge (from `sm`, the band has no
bottom padding so the tabs touch the page), profile right; a bottom tab bar below `sm`
(640px). My decks is a deck rail on the left and the open deck on the right; Search is a
field, a filter row and the card grid. Spacing runs on an 8px base (`spacing` tokens). Touch
targets are at least 44px below `sm`.

## Elevation & Depth

Flat by default. In dark mode depth comes from surface steps and hairlines; in light mode from
small neutral shadows tinted with the ramp's darkest ink (`rgb(27 36 38)`), never coloured. The
header band has no shadow and no bottom rule: the current divider tab runs straight into the
page. The one lifted object in the world is the white section label (`0 1px 2px rgb(27 36 38 /
0.18), 0 3px 8px rgb(27 36 38 / 0.08)`), a soft sticker lift rather than an outline, so it
never reads as a button. Glass (16px blur, fill near 0.9) is for things that float over
content: the command palette, menus and the mobile bottom bar. Modals and panels are solid.

**The No Glow Rule.** No coloured shadows, gradient text, halos or radial washes.

## Shapes

Gently rounded controls (8px buttons, 6px theme options and label strips, 12px panels, modals
and chart frames, full pills for counts, chips, avatars and switches). The world adds one
silhouette, the divider tab: a 12px top-rounded tab with square feet that rises from a rule.

- **Header tabs** rise from the band; the current one takes the page's ground colour.
- **Zone dividers** rise from the deck's zone row (a strong hairline); the current one takes
  the panel's colour and a matching border, and covers the rule by 1px.
- **Label strip:** turned -1 degree, as a hand-applied sticker lands. It is the only rotated
  element in the app.

**The Off Level Once Rule.** Only the section label is turned. Chips, pills, tabs and panels sit
square.

## Components

### Buttons

- **Shape:** gently rounded (8px), 44px minimum height on phones.
- **Primary:** deck teal with white text in light, aqua teal with dark text in dark. One per
  screen; the deck's Edit button is the main example.
- **Hover / Press:** a colour step (`deck-teal-deep`), a 0.98 press scale. No lift or glow.
- **Secondary / Ghost / Danger:** panel with a strong hairline; text only; fail red.
  Destructive actions live in menus and ask for confirmation. Colour never encodes which
  action a button runs.

### Navigation

- **Header tabs (divider tabs):** white at 10% on the band with `on-band-muted` text, white
  text and 15% on hover. The current tab is a divider in the page's ground colour with ink
  text, and its focus ring returns to teal because it is off the band.
- **Content tabs (Cards, Strategy, Stats):** text tabs on a hairline; the current one takes ink
  and a 2px teal rule.
- **Bottom tabs (phone):** icon over label on a glass bar; the current one is teal.

### Zone dividers (signature)

A deck's zones (main deck, sideboard, maybe, tokens) as binder dividers on one row, each with
its count in a small pill. Inactive dividers are raised surfaces with secondary text; the open
one is panel-coloured, bordered, and its count pill turns teal.

### Section label and count (signature)

A deck section's name on a white label strip, turned -1 degree with a soft lift, and its card
count on a teal pill at the right, like the count written on a box's spine.

### Format chip

A deck's format and its verdict on one pill: the format named, then a check or a cross in pass
green or fail red, with an accessible label, so it never rests on colour alone. Small and
neutral in every library row; large beside the open deck's title, with a soft status fill and
a status border at 50%.

### Theme choice

Two named options, Light and Dark, in a small radio group in the profile menu, so the theme is
read rather than inferred from a track colour. The selected option is a panel surface with a
faint shadow (the pressed surface in dark). The effects setting stays an on/off switch with a
quiet teal track.

### Brand mark

A card standing on an anvil with a peach spark, in `currentColor` (white) on the band. It
replaced the Planeswalker symbol.

## Do's and Don'ts

### Do:

- **Do** take every colour from a role token; raw shades only inside `variables.css`.
- **Do** use the 700 weight only through the one display rule: titles, the wordmark, section
  labels and counts.
- **Do** show a deck's format and legality with the format chip, wherever a deck is listed or
  opened.
- **Do** move between sections and zones with divider tabs, and name deck sections with the
  white label strip and a teal count pill.
- **Do** keep one curve (`--ease-out`), short durations and named transitions. The world adds
  no authored motion; loops only for live state.
- **Do** give every interactive element `:focus-visible`, and keep text roles at WCAG AA in
  both themes.

### Don't:

- **Don't** use W/U/B/R/G hues for chrome, brand or chart series that are not colour identity.
- **Don't** set any weight above 600 outside the display rule.
- **Don't** add capitals or tracking; no kickers or eyebrow labels.
- **Don't** put colour anywhere in the chrome except the petrol band, its peach spark and teal.
- **Don't** rotate anything but the section label, or outline the label like a button.
- **Don't** add `transition: all`, coloured shadows, glows or gradient text.
- **Don't** use Wizards of the Coast trademarks or licensed fonts.

## Checks

- `yarn style:check` counts the signals above against ceilings in
  `scripts/style-baseline.json` that only go down. The world holds `heavyWeights` at 1 (the
  single display-weight rule, now Rubik 700) and returns `uppercase` to 4 (set and language
  codes only). Raising either needs a new decision here.
- `yarn test:e2e:visual` captures the main screens in light and dark, desktop and phone, into
  `visual-results/` for review by eye.
- `e2e/contrast.spec.ts` keeps text roles at WCAG AA in both themes; the Caixa de deck build
  passes it.
