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

Every Tailwind grey family (`gray`, `slate`, `zinc`) resolves to one cool grey ramp with a teal
cast, from binder-sleeve grey (`50`) to teal steel (`950`). Prefer the roles below; the remap
only keeps any leftover raw grey inside the palette.

| Shade | Value     |     | Shade | Value     |
| ----- | --------- | --- | ----- | --------- |
| `50`  | `#f6f8f8` |     | `600` | `#56625f` |
| `100` | `#eef1f1` |     | `700` | `#475152` |
| `200` | `#e5eaea` |     | `800` | `#343c3d` |
| `300` | `#d9e0e0` |     | `900` | `#2b3233` |
| `400` | `#a7b3b2` |     | `950` | `#1f2526` |
| `500` | `#7b8786` |     |       |           |

## Color — surface and text roles

Light is pale binder-sleeve grey with white panels and dark ink; dark is a cool teal-tinted
steel, lit rather than black, with panels one step up.

| Token                  | Utilities                               | Light     | Dark      | Usage                                          |
| ---------------------- | --------------------------------------- | --------- | --------- | ---------------------------------------------- |
| `--color-surface-0`    | `bg-surface-0`                          | `#eef1f1` | `#2b3233` | Page background, current header tab            |
| `--color-surface-1`    | `bg-surface-1`                          | `#ffffff` | `#343c3d` | Cards, panels, modals, current zone divider    |
| `--color-surface-2`    | `bg-surface-2`                          | `#e5eaea` | `#3e4748` | Raised: inputs, hover, chips, inactive divider |
| `--color-surface-3`    | `bg-surface-3`                          | `#d9e0e0` | `#475152` | Pressed, selected, inactive zone counts        |
| `--color-fg`           | `text-fg`                               | `#1b2426` | `#edf2f1` | Primary text                                   |
| `--color-fg-secondary` | `text-fg-secondary`                     | `#43504f` | `#cbd6d4` | Secondary text, inactive tabs                  |
| `--color-fg-muted`     | `text-fg-muted`                         | `#53605f` | `#b9c5c3` | Meta, captions, icons (AA on every surface)    |
| `--color-line`         | `border-line` `divide-line` `ring-line` | fg at 12% | fg at 13% | Hairlines                                      |
| `--color-line-strong`  | `border-line-strong`                    | fg at 24% | fg at 24% | Control borders, the zone-divider row          |

## Color — the deck box band

The header band, in both themes; it goes one shade deeper in dark so it still reads as the
box. `--color-on-chrome` and `--color-chrome-accent` do not switch with `html.dark`.

| Token                     | Utility                | Light     | Dark      | Usage                                                 |
| ------------------------- | ---------------------- | --------- | --------- | ----------------------------------------------------- |
| `--color-chrome`          | `bg-chrome`            | `#0f5c5c` | `#0c4a4a` | Header band (matte petrol teal)                       |
| `--color-chrome-edge`     | `border-chrome-edge`   | `#0b4a4a` | `#093a3a` | Declared for the band's edge; unused (no bottom rule) |
| `--color-on-chrome`       | `text-on-chrome`       | `#ffffff` | `#ffffff` | Text and mark on the band, focus ring on the band     |
| `--color-on-chrome-muted` | `text-on-chrome-muted` | `#cfe6e4` | `#c5e2df` | Inactive header tabs                                  |
| `--color-chrome-accent`   | `fill-chrome-accent`   | `#ffd9a8` | `#ffd9a8` | Peach: the brand mark's spark                         |

## Color — the write-on label

The white label strip a deck section's name sits on, the same in both themes.

| Token              | Utility         | Value     | Usage                    |
| ------------------ | --------------- | --------- | ------------------------ |
| `--color-strip`    | `bg-strip`      | `#ffffff` | Section label background |
| `--color-on-strip` | `text-on-strip` | `#1b2426` | Section label ink        |

## Color — action and state roles

| Token                                  | Light                 | Dark                  | Usage                                                             |
| -------------------------------------- | --------------------- | --------------------- | ----------------------------------------------------------------- |
| `--color-primary` / `-hover`           | `#0d6767` / `#0a5252` | `#6fd0c9` / `#8ddbd5` | Teal: the one primary action per screen (Edit, Save)              |
| `--color-on-primary`                   | `#ffffff`             | `#0b2a2a`             | Text and icons on primary and on teal count pills                 |
| `--color-accent`                       | `#0d6767`             | `#6fd0c9`             | Teal: selection, links, content-tab rule, section and zone counts |
| `--color-accent-soft`                  | teal at 12%           | aqua at 15%           | Selected background, text selection                               |
| `--color-focus`                        | `#0d6767`             | `#6fd0c9`             | Keyboard focus ring (white on the band)                           |
| `--color-secondary` / `-hover`         | `surface-2` / `-3`    | `surface-2` / `-3`    | Aliases of the raised and pressed surfaces                        |
| `--color-switch-on`                    | `#4f8f8c`             | `#3f7d7a`             | Quiet teal "on" track of the effects switch                       |
| `--color-success` / `-hover` / `-soft` | `#2f6b1f` / `#255617` | `#a6dc8f` / `#bce5aa` | Valid (format chip check), owned, positive change                 |
| `--color-danger` / `-hover` / `-soft`  | `#a3231b` / `#861c16` | `#f9ada2` / `#fbc2ba` | Invalid (format chip cross), errors, destructive confirmation     |
| `--color-warning` / `-hover` / `-soft` | `#7c4c0a` / `#663e08` | `#efbf6c` / `#f3cc8a` | Editing, unsaved, missing cards, commander tags                   |

`--color-on-success`, `--color-on-danger` and `--color-on-warning` are `#ffffff` in light and
`#1b2426` in dark.

Blue, red, green, yellow and purple already mean mana, so the chrome never uses them as
brand colour; teal sits between two of them and is only ever chrome. Status colours always
travel with a label or an icon.

### Buttons

`.primary-button` (teal), `.secondary-button` (surface + hairline), `.ghost-button` (text
only), `.danger-button` and `.success-button` in [`buttons.css`](../src/style/buttons.css).
Hover is a colour step and press a small scale; no lift, glow or coloured shadow.

## Typography

| Token            | Utility        | Value                                         | Usage                                                                           |
| ---------------- | -------------- | --------------------------------------------- | ------------------------------------------------------------------------------- |
| `--font-sans`    | `font-sans`    | `Rubik Variable, ui-sans-serif, system-ui, …` | Body and UI (applied to `body`); everything that is read                        |
| `--font-display` | `font-display` | `Rubik Variable, ui-sans-serif, system-ui, …` | Titles, the wordmark, section labels and counts; never running text. Always 700 |

> The namespace is `--font-*` (Tailwind v4), **not** `--font-family-*` (v3).

> Rubik ships with the app (`@fontsource-variable/rubik`, imported in `src/main.tsx`). It is
> not loaded from Google Fonts: offline, the app would fall back to system faces.

### Type scale

Semantic size rungs on the Tailwind v4 `--text-*` namespace, each carrying a paired
line-height and letter-spacing. They **add to** (never replace) the built-in
`text-xs…text-9xl` scale.

| Token            | Utility        | Size        | Leading | Tracking  | Usage                       |
| ---------------- | -------------- | ----------- | ------- | --------- | --------------------------- |
| `--text-display` | `text-display` | `1.875rem`  | `1.15`  | `-0.02em` | Hero/section display titles |
| `--text-heading` | `text-heading` | `1.25rem`   | `1.3`   | `-0.01em` | Modal/panel titles          |
| `--text-body`    | `text-body`    | `0.9375rem` | `1.6`   | —         | Long-form body copy         |
| `--text-caption` | `text-caption` | `0.75rem`   | `1.4`   | `0.02em`  | Meta, labels, captions      |

Rubik is used at 400, 500 and 600 for text. The display role is set at 700 by one rule in
`components.css` (the "Caixa de deck" section), the only weight above 600 in the app
(`heavyWeights: 1` in `scripts/style-baseline.json`). The open deck's title is 26px, 34px from
`lg`; section labels 18px; counts 14px; the wordmark 22px. Labels, tabs and table heads are
sentence case and untracked; capitals appear only where the game's own data uses them (set and
language codes), `uppercase: 4`.

> `body` sets `font-variant-numeric: tabular-nums`, so counters, prices, life totals and
> percentages line up and do not jitter as they change.

### Icons

One family: Lucide, through `react-icons/lu`. Icons take the colour of their text role and
size with the surrounding `text-*` class. Mana symbols (Scryfall SVGs via
`getSymbolUrl` / `parseTextWithSymbols`) are the only coloured iconography. Icon suggestions
for the world are in [IDENTITY_ROADMAP.md](IDENTITY_ROADMAP.md).

## World classes

The world's components are classes in [`components.css`](../src/style/components.css) (the
"Caixa de deck" section), [`buttons.css`](../src/style/buttons.css) and
[`layout.css`](../src/style/layout.css). They take every colour from the roles above.

| Class                                         | Usage                                                                                       |
| --------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `.tab-button` / `-active`                     | Header tabs as dividers rising from the band; the current one is `surface-0` with `fg` text |
| `.zone-divider` / `-active` / `-count`        | Deck zones as dividers on `.deck-zone-row`; the current one is `surface-1`, count in teal   |
| `.section-label`                              | White label strip, 6px radius, turned -1deg, soft lift shadow                               |
| `.section-count`                              | Teal count pill, 28px high                                                                  |
| `.format-chip` / `-pass` / `-fail` / `-large` | Format name and a check or cross; large adds a status fill and border                       |
| `.deck-content-tab` / `-active`               | Text tabs on a hairline; the current one takes a 2px teal rule                              |
| `.theme-choice` / `-option`                   | Light and Dark radio group in the profile menu                                              |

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
tinted with the ramp's darkest ink (`27 36 38`). Dark mode leans on surface steps and hairlines;
shadows there are for things that float. These override Tailwind's built-in `shadow-*`.

| Token           | Utility       | Intent                            |
| --------------- | ------------- | --------------------------------- |
| `--shadow-xs`   | `shadow-xs`   | Hairline lift (chips, inputs)     |
| `--shadow-sm`   | `shadow-sm`   | Resting cards, list items         |
| `--shadow-base` | `shadow-base` | Default surface elevation         |
| `--shadow-md`   | `shadow-md`   | Buttons, raised cards, hover lift |
| `--shadow-lg`   | `shadow-lg`   | Popovers, dropdowns               |
| `--shadow-xl`   | `shadow-xl`   | Floating panels, sidebars         |
| `--shadow-2xl`  | `shadow-2xl`  | Modals, full-screen overlays      |

## Glass (overlays only)

A translucent fill over a `backdrop-blur`, with a hairline border, for things that float
over content: the command palette, the profile menu and dropdowns. Modals and panels are
solid `surface-1`. The `.surface-glass` helper class (in
[`layout.css`](../src/style/layout.css)) bundles the four tokens.

| Token                  | Value                     | Usage                        |
| ---------------------- | ------------------------- | ---------------------------- |
| `--glass-blur`         | `16px`                    | Backdrop blur radius         |
| `--glass-fill-light`   | `rgb(255 255 255 / 0.9)`  | Panel fill, light theme      |
| `--glass-fill-dark`    | `rgb(52 60 61 / 0.92)`    | Panel fill, dark theme       |
| `--glass-border-light` | `rgb(27 36 38 / 0.12)`    | Hairline border, light theme |
| `--glass-border-dark`  | `rgb(237 242 241 / 0.14)` | Hairline border, dark theme  |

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
alone); `transition-all` is not used. Looping animation is kept for loading skeletons only, the world adds no authored motion,
hover moves at most 2px and never scales, and everything decorative checks `motionEnabled`
(the effects toggle folded with `prefers-reduced-motion`).

| Token               | Value   | Use                   |
| ------------------- | ------- | --------------------- |
| `--transition-fast` | `150ms` | Hover, press, toggles |
| `--transition-base` | `220ms` | Menus, popovers       |
| `--transition-slow` | `400ms` | Entrances, sheets     |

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

| Token group                                         | Purpose                                                                                                                                                                             |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--chart-surface` / `--chart-grid` / `--chart-axis` | Chart chrome (frame bg, gridlines, axis line)                                                                                                                                       |
| `--chart-text-primary` / `-secondary` / `-muted`    | Tick labels, tooltip/legend ink                                                                                                                                                     |
| `--chart-sequential-1..4`                           | Neutral grey-teal ramp, low→high magnitude — ordinal ranks (`RarityPanel`) or plain magnitude (`ManaCurvePanel`, `TypesBreakdownPanel`, `ConsistencyPanel`, `BudgetEstimatorPanel`) |
| `--chart-status-good/-warning/-serious/-critical`   | Reserved status meaning (e.g. "keepable hand" in `ConsistencyPanel`, "lands available" in `ManaPipAnalysisPanel`) — never reused as a generic series                                |
| `--chart-mana-w/-u/-b/-r/-g/-c`                     | Fixed MTG mana-color identity, always paired with the mana-symbol icon (`parseTextWithSymbols`) so identity never rests on hue alone                                                |

**Mana-color mapping** (`MANA_CHART_COLOR` in `chartTheme.ts`): W→yellow slot,
U→blue slot, R→red slot, G→green slot, B→a
dedicated violet **not shared with the light-mode value** — the palette's stock dark
violet (`#9085e9`) sits at ΔE 2.5 from dark-mode blue under protanopia simulation
(below the CVD floor), which matters here because W/U/B/R/G are always adjacent in
Magic's canonical color-wheel order; `#7c3aed` clears ΔE 23.6 and is used instead for
`--chart-mana-b` in `html.dark` only. C (colorless) uses the plain muted-gray token,
outside the hue set entirely.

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
