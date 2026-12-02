# Identity roadmap: icons and future themes

Suggestions for later versions of the deck-box identity ([DESIGN.md](../DESIGN.md)). Nothing
here ships yet; each item names what it would change and the check it has to pass.

## Icons

Today every icon is Lucide, through `react-icons/lu`: one stroke weight, rounded caps, drawn
on a 24px grid. That stays the base, and it suits the world: Lucide's rounded ends match
Rubik's rounded corners. Standard controls (search, close, chevrons, plus and minus, trash,
undo) keep the shapes people already know. The suggestions below give the world's own jobs
the world's own objects, the boxes, dividers and labels a player keeps cards in, all from the
same Lucide set so stroke and weight never mix.

| Job                   | Today                         | Suggested      | Why                                                                                   |
| --------------------- | ----------------------------- | -------------- | ------------------------------------------------------------------------------------- |
| My decks (tab)        | `LuLayers`                    | `LuPackage`    | A deck lives in a deck box; the tab becomes the box itself.                           |
| Collection (tab)      | `LuPackageOpen`               | `LuArchive`    | The collection is the storage box on the shelf, bigger than a deck box.               |
| Main deck divider     | text only                     | `LuLayers`     | Freed from the tab above, the card stack names the main deck.                         |
| Sideboard divider     | text only                     | `LuFolderOpen` | The divider you flip open between games.                                              |
| Format verdict (chip) | `LuCheck` / `LuX` in the chip | `LuBadgeCheck` | In Deck Doctor's summary, where the verdict is explained, a badge reads as "checked". |
| Tags                  | `LuTag`                       | `LuTags`       | Several labels on one deck, like the stickers on a box.                               |
| Wishlist              | `LuHeart`                     | `LuBookmark`   | A heart reads as "favourite"; a wishlist is a page you mark to come back to.          |
| Prices                | `LuDollarSign`                | `LuTag`        | A price label, as in the store's singles case; it works for USD, EUR and TIX alike.   |
| Deck notes tab        | `LuPencil`                    | `LuStickyNote` | Notes stuck on the box; a pencil also means "rename".                                 |
| Version history       | `LuHistory`                   | `LuHistory`    | Already right.                                                                        |
| Playtest              | `LuDices`                     | `LuDices`      | Already right.                                                                        |
| Life counter          | `LuSwords`                    | `LuSwords`     | Already right; swords stay for the table.                                             |

Rules that hold for any new icon:

- **No mana colours.** Icons take the text roles or teal, never W/U/B/R/G hues; mana symbols
  stay the only coloured iconography.
- **Stroke for actions, fill only for the brand.** The peach spark in the mark is the one
  filled glyph.
- **A label travels with it.** An icon that changes meaning (a box for "My decks") keeps its
  text label until people have learned it, and always keeps its accessible name.
- **Labels and dividers are not icons.** The white label strips and the divider tabs are
  surfaces drawn in CSS; they never shrink into a pictogram.
- **App icon.** `resources/icon.svg` is still the anvil and card on graphite. The next step is
  the same shapes in white with the peach spark on the petrol band (`#0f5c5c`), so the
  installed app matches the header.

## Future themes

Every theme is a set of values for the same roles (`surface-*`, `fg*`, `line*`, `chrome*`,
`strip`, `accent`, status colours), switched by an attribute on `<html>` the way `html.dark`
works today. Components never change. Every theme has to:

- pass `e2e/contrast.spec.ts` (the spec would loop over themes instead of light and dark);
- leave the mana colours alone, in the chrome and in charts;
- keep the format chip's pass and fail marks readable on its surfaces;
- keep the white label strips readable (they carry dark ink in every theme);
- come with a capture set from `yarn test:e2e:visual`.

The theme control in the profile menu (two named options today) grows into a short list once
there are more than two, with "Match system" as the first entry.

| Theme                      | Ground and chrome                                           | Who it is for                                                                            |
| -------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| **Sleeve** (current light) | Pale grey-teal ground, white panels, petrol band            | Daylight, the default for light systems.                                                 |
| **Box** (current dark)     | Teal-tinted steel, white text, deeper petrol band           | Evening sessions, the default for dark systems.                                          |
| **Night shift**            | Near-black ground (`#1f2526`), dimmer band, aqua teal kept  | Late play in a dark room, OLED phones; the people who liked the old deep graphite.       |
| **High contrast**          | Pure black or white, 2px lines, chips with a solid border   | Low vision and bright sunlight at the table; aims for WCAG AAA on text.                  |
| **Box colours**            | The same world with the band in another matte box colour    | Players who match the app to their own deck box; neutral colours only, never a mana hue. |
| **Forge**                  | Steel and ash grounds, leather band, bronze, stamped titles | The first staging round (PR #93), kept as an option for those who preferred it.          |
| **Binder**                 | Cream paper and the serif titles of 0.11                    | Players who preferred the quieter look of the first release.                             |

Separate from themes, and worth doing first: a **colour-blind-safe mana palette** for charts
and pips (already validated for one pair in `variables.css`), offered as a setting that works
with every theme.
