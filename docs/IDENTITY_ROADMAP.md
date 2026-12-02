# Identity roadmap: icons and future themes

Suggestions for later versions of the Forge identity ([DESIGN.md](../DESIGN.md)). Nothing
here ships yet; each item names what it would change and the check it has to pass.

## Icons

Today every icon is Lucide, through `react-icons/lu`: one stroke weight, rounded caps, drawn
on a 24px grid. That stays the base. Standard controls (search, close, chevrons, plus and
minus, trash, undo) keep the shapes people already know. The suggestions below give the
world's own jobs the world's own objects, all from the same Lucide set so stroke and
weight never mix.

| Job                    | Today                              | Suggested                                                     | Why                                                                               |
| ---------------------- | ---------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Edit a deck            | `LuSquarePen`                      | `LuAnvil`                                                     | Editing is work on the bench; the anvil is already in the brand mark.             |
| New deck               | `LuPlus`                           | `LuHammer` (only on the "New deck" button)                    | Starting a deck is the first strike; plus stays for adding a card.                |
| Format verdict (stamp) | `LuCheck` / `LuX` inside the stamp | `LuStamp` in the stamp's tooltip and in Deck Doctor's summary | Names the signature move where it is explained.                                   |
| Playtest               | `LuDices`                          | `LuDices`                                                     | Already right; the dice also open Deck Doctor's playout, which is a test too.     |
| Life counter           | `LuSwords`                         | `LuSwords`                                                    | Already right; swords stay for the table.                                         |
| Collection             | `LuPackageOpen`                    | `LuArchive`                                                   | A binder box on the shelf, closer to how players store cards.                     |
| Wishlist               | `LuHeart`                          | `LuBookmark`                                                  | A heart reads as "favourite"; a wishlist is a bookmark to come back to.           |
| Prices                 | `LuDollarSign`                     | `LuTag`                                                       | A price tag, as in the store's singles case; it works for USD, EUR and TIX alike. |
| Deck Doctor            | `LuStethoscope`                    | `LuFlame`                                                     | Testing in the fire: the doctor heats the deck to find weak spots.                |
| Version history        | `LuHistory`                        | `LuScroll`                                                    | The deck's record of changes, kept like a smith's ledger.                         |
| Deck notes tab         | `LuPencil`                         | `LuNotebookPen`                                               | The match log already uses it; a pencil also means "rename".                      |

Rules that hold for any new icon:

- **No mana colours.** Icons take the text roles or bronze, never W/U/B/R/G hues; mana
  symbols stay the only coloured iconography.
- **Stroke for actions, fill only for the brand.** The bronze spark in the mark is the one
  filled glyph.
- **A label travels with it.** An icon that changes meaning (anvil for edit) keeps its text
  label until people have learned it, and always keeps its accessible name.
- **Hand marks are not icons.** The soapstone underline and the ring around counts are marks,
  drawn once in `src/style/variables.css`; they never become buttons.
- **App icon.** `resources/icon.svg` is still the anvil and card on graphite. The next step
  is the same shapes in soapstone and bronze on the leather band (`#5a412f`), so the
  installed app matches the header.

## Future themes

Every theme is a set of values for the same roles (`surface-*`, `fg*`, `line*`, `chrome*`,
`accent`, status colours), switched by an attribute on `<html>` the way `html.dark` works
today. Components never change. Every theme has to:

- pass `e2e/contrast.spec.ts` (the spec would loop over themes instead of light and dark);
- leave the mana colours alone, in the chrome and in charts;
- keep the format stamp's pass and fail inks readable on its surfaces;
- come with a capture set from `yarn test:e2e:visual`.

The theme control in the profile menu (two named options today) grows into a short list
once there are more than two, with "Match system" as the first entry.

| Theme                    | Ground and chrome                                           | Who it is for                                                                          |
| ------------------------ | ----------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| **Ash** (current light)  | Ash paper, iron ink, leather band                           | Daylight, the default for light systems.                                               |
| **Steel** (current dark) | Mid-grey steel, soapstone text, leather band                | Evening sessions, the default for dark systems.                                        |
| **Night shift**          | Near-black steel (`#1e2023`), dimmer leather, bronze kept   | Late play in a dark room, OLED phones; the people who liked the old deep graphite.     |
| **High contrast**        | Pure black or white, 2px lines, stamps with a double border | Low vision and bright sunlight at the table; aims for WCAG AAA on text.                |
| **Binder**               | Cream paper and the serif titles of 0.11                    | Players who preferred the quieter look; keeps the old world as an option.              |
| **Decklist**             | Form paper with rose printer's ink and ruled boxes          | A light theme for tournament prep; the direction that ranked first before the roll.    |
| **Playmat**              | Charcoal felt with a stitched edge on panels                | A darker, softer option; felt colour stays neutral so it never reads as a mana colour. |

Separate from themes, and worth doing first: a **colour-blind-safe mana palette** for charts
and pips (already validated for one pair in `variables.css`), offered as a setting that works
with every theme.
