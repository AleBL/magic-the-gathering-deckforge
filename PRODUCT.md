# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The author, and players like them: people who build their own Magic: The Gathering decks. They
search cards, assemble and tune lists, check legality and mana, goldfish a few hands, and track
what they own. Sessions are long and repetitive (search, add, check, adjust), often on a laptop
next to a physical collection, sometimes on a phone at the table.

It is a personal tool, open to anyone who wants it, not a product chasing growth.

## Jobs, in order of frequency

1. Find a card (search, filters, card detail with printings).
2. Build and edit a deck (zones, quantities, commander, notes, versions).
3. Check a deck (validation, statistics, Deck Doctor, mana base).
4. Test a deck (playtest simulator, opening hands).
5. Keep the collection (owned, wishlist, imports).

## Product Purpose

**MTG Deck Forge** is an offline-first workbench for building, testing and maintaining Magic
decks and a card collection. It runs as a desktop app (Electron) and as an installable web app
(PWA), in English, Spanish and Portuguese.

It succeeds when a player can build, test and maintain their decks in it without needing another
app.

## Positioning

Four things together set it apart from online deck builders such as Moxfield and Archidekt:

- **Your data, no account.** Decks and collection live on the player's device and work offline,
  with no login. The whole profile backs up to one JSON file.
- **The deck is really tested.** Deck Doctor, a thousand-game simulation, sample hands and a
  playtest table sit where the deck is built.
- **Decks tied to the physical collection.** Copies are tracked by printing, with a wishlist,
  actual-size proxy printing and a life counter for the table.
- **Portuguese and Spanish in full.** Interface, validation and card text search work in all
  three languages, not only in English.

## Operating Context

- At a desk: a laptop beside the physical cards, for long building and cataloguing sessions.
- At the table: a phone, for a quick look at a deck or the life counter.
- Lists come in and go out as text and files: MTG Arena, MTGO, `.dec`, CSV and JSON.

## Capabilities and Constraints

- Offline first: data lives in IndexedDB (Dexie); Scryfall is the only network dependency
  and can be slow or down. The UI must stay honest about that.
- Card data, symbols and images come from Scryfall. Never use Wizards of the Coast
  trademarks as UI decoration, never Beleren or other licensed fonts.
- Three locales in parity (`yarn i18n:check`); copy changes touch all three.
- Card art is the richest content on screen. The chrome stays quiet so the art can lead.

**Undecided:** optional cloud sync. It would mean operating a service, so it waits for a decision
by the author. Until then, do not promise or imply sync between devices.

## Surface mode

Every screen is **Operate**: the visitor came to finish a task. Scanability, consistency
and familiar controls outrank expression. The world shows in type, palette, density and
one signature detail, never in the layout or the controls.

## Voice

Plain and exact, like a rules reference. Short labels in sentence case, no exclamation
marks, no hype. Errors name the problem and the next step, and never blame a service for a
failure the app cannot attribute to it.

## Evidence on Hand

- The live web app: <https://mtgdeckforge.a-barros.uk/>.
- Public MIT repository with Windows, macOS and Linux builds on GitHub Releases:
  <https://github.com/AleBL/magic-the-gathering-deckforge>.
- A demo profile with decks and a collection (`yarn seed:profile`), and screen captures in light
  and dark, desktop and phone (`yarn test:e2e:visual`).

There are no testimonials, user counts, press or case studies. Do not invent them.

## Product Principles

1. **The player owns the data.** No feature may require an account or strand what is on the device.
2. **Finish the task first.** Scanability and familiar controls win over expression.
3. **Build and test in one place.** Checking a deck should not mean leaving it.
4. **Respect the physical card.** A copy is a specific printing the player holds, not just a name.
5. **Be honest about state.** Say what is offline, missing, estimated or unsaved.

## Accessibility & Inclusion

- WCAG 2.2 AA is the standard for all work: contrast in both themes, keyboard, focus and touch
  targets. `e2e/contrast.spec.ts` already enforces text contrast.
- Text must be comfortable to read through long sessions. The author finds the current text too
  small, above all in My decks, even where the screen has room to spare.
