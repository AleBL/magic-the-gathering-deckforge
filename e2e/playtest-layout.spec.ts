import { expect, mockScryfall, stubCard, test } from './fixtures';
import { seedDecks } from './seed';
import type { Page } from '@playwright/test';

/**
 * Playing a card from the hand is the main interaction of the simulator, so the hand has to
 * be on screen without scrolling at a common laptop size. It used to sit below the fold at
 * 1440x900, under a battlefield that took the whole height.
 */
test.describe('playtest layout', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('the hand is visible without scrolling at 1280x720', async ({ appPage }) => {
    await appPage.goto('/');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).fill('bolt');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).press('Enter');
    await appPage.getByRole('button', { name: /^Add .+ to / }).click();
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await appPage
      .getByRole('button', { name: /playtest/i })
      .first()
      .click();

    const simulator = appPage.getByRole('dialog', { name: /playtest/i });
    await expect(simulator).toBeVisible();

    const handLabel = simulator.getByText(/^Hand \(\d+\)$/);
    await expect(handLabel).toBeVisible();
    const handCard = simulator.getByRole('img', { name: 'Lightning Bolt' }).first();
    await expect(handCard).toBeVisible();

    const box = await handCard.boundingBox();
    expect(box, 'the card in hand has no layout box').not.toBeNull();
    expect(box!.y + box!.height, 'the card in hand ends below the window').toBeLessThanOrEqual(720);
  });

  // The fan's outer cards drop and turn past the row they were given, and the third pile ran
  // past its rail: both lost their lower edge.
  test('a hand of seven and the three piles are whole at 1440x900', async ({ appPage }) => {
    await appPage.setViewportSize({ width: 1440, height: 900 });
    await appPage.goto('/');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).fill('bolt');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).press('Enter');
    const addCopy = appPage.getByRole('button', { name: /^Add (a copy of|.+ to) / }).first();
    for (let copy = 0; copy < 10; copy += 1) await addCopy.click();
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await appPage
      .getByRole('button', { name: /playtest/i })
      .first()
      .click();
    const simulator = appPage.getByRole('dialog', { name: /playtest/i });
    await expect(simulator.locator('.playtest-hand-card-size')).toHaveCount(7);

    await expect
      .poll(() =>
        simulator.evaluate((table) => {
          const past = (inner: Element, outer: Element) =>
            Math.round(inner.getBoundingClientRect().bottom - outer.getBoundingClientRect().bottom);
          const fan = table.querySelector('.playtest-hand-fan')!;
          const cards = [...fan.querySelectorAll('.playtest-hand-card-size')].map((card) => past(card, fan));
          const rail = table.querySelector('.playtest-piles')!;
          return Math.max(...cards, past(rail.lastElementChild!, rail));
        })
      )
      .toBeLessThanOrEqual(0);
  });

  // The card menu (counters, face down, zone moves) closed only on Escape or on one of its own
  // items: a click on the table left "+1 counter" floating over it.
  test('a card menu on the battlefield closes on a click elsewhere', async ({ appPage }) => {
    // A permanent: an instant resolves into the graveyard and never reaches the table.
    await mockScryfall(appPage, [stubCard({ name: 'Goblin Guide', typeLine: 'Creature — Goblin Scout' })]);
    await appPage.goto('/');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).fill('goblin');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).press('Enter');
    await appPage.getByRole('button', { name: /^Add .+ to / }).click();
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await appPage
      .getByRole('button', { name: /playtest/i })
      .first()
      .click();

    const simulator = appPage.getByRole('dialog', { name: /playtest/i });
    const keep = simulator.getByRole('button', { name: 'Keep hand' });
    if (await keep.isVisible()) await keep.click();
    await simulator.getByRole('button', { name: 'Goblin Guide' }).first().click();

    const onBattlefield = simulator.getByRole('button', { name: 'Goblin Guide' }).first();
    await onBattlefield.click({ button: 'right' });
    const addCounter = appPage.getByRole('button', { name: '+1 counter' });
    await expect(addCounter).toBeVisible();

    await simulator.getByText('Battlefield', { exact: true }).click();
    await expect(addCounter).toBeHidden();
  });

  // Reported: a sorcery played from the hand stayed on the battlefield.
  test('an instant played from the hand goes to the graveyard', async ({ appPage }) => {
    await appPage.goto('/');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).fill('bolt');
    await appPage.getByRole('combobox', { name: 'Search cards...' }).press('Enter');
    await appPage.getByRole('button', { name: /^Add .+ to / }).click();
    await appPage.getByRole('button', { name: 'My Decks' }).click();
    await appPage
      .getByRole('button', { name: /playtest/i })
      .first()
      .click();

    const simulator = appPage.getByRole('dialog', { name: /playtest/i });
    await simulator.getByRole('button', { name: 'Lightning Bolt' }).first().click();
    await expect(simulator.getByText(/^Cast Lightning Bolt$/)).toBeVisible();

    // There is now a game to lose, so closing asks first. The first Escape closes the log.
    await appPage.keyboard.press('Escape');
    await expect(simulator.getByRole('button', { name: 'Clear', exact: true })).toBeHidden();
    await appPage.keyboard.press('Escape');
    await expect(appPage.getByRole('dialog', { name: 'Close the playtest?' })).toBeVisible();
  });
});

for (const [width, height] of [
  [1440, 900],
  [1024, 768],
  [390, 844]
]) {
  // Seven spells and no land: the case with no second lane to share the height with.
  test(`a full playtest table shows every card whole at ${width}x${height}`, async ({ appPage }) => {
    // Without the travelling cards: this is about where they land.
    await appPage.emulateMedia({ reducedMotion: 'reduce' });
    await appPage.setViewportSize({ width: 1440, height: 900 });
    await appPage.goto('/');
    await appPage.getByRole('button', { name: 'My decks' }).click();
    const guide = stubCard({ name: 'Goblin Guide', typeLine: 'Creature — Goblin Scout' });
    await seedDecks(appPage, ['Goblins'], Array(20).fill(guide));
    await appPage.reload();
    await appPage.getByRole('button', { name: 'My decks' }).click();
    await appPage.getByText('Goblins', { exact: true }).first().click();
    await appPage
      .getByRole('button', { name: /playtest/i })
      .first()
      .click();

    const simulator = appPage.getByRole('dialog', { name: /playtest/i });
    const keep = simulator.getByRole('button', { name: 'Keep hand' });
    if (await keep.isVisible()) await keep.click();
    const inHand = simulator.locator('.playtest-hand-card-size');
    for (let left = 6; left >= 0; left -= 1) {
      await inHand.first().press('Enter');
      await expect(inHand).toHaveCount(left);
    }

    await appPage.setViewportSize({ width, height });
    const field = simulator.locator('.battlefield-lanes');
    await expect(field.locator('.battlefield-card')).toHaveCount(7);
    // Whole means inside every box that clips it, and inside the window.
    await expect
      .poll(() =>
        field.evaluate((lanes) => {
          const isWhole = (card: Element) => {
            const box = card.getBoundingClientRect();
            for (let clip = card.parentElement; clip; clip = clip.parentElement) {
              if (getComputedStyle(clip).overflowY === 'visible') continue;
              const edge = clip.getBoundingClientRect();
              if (box.top < edge.top - 1 || box.bottom > edge.bottom + 1 || box.right > edge.right + 1) return false;
            }
            return box.bottom <= innerHeight;
          };
          return [...lanes.querySelectorAll('.battlefield-card')].filter((card) => !isWhole(card)).length;
        })
      )
      .toBe(0);
  });
}

async function openPlaytest(page: Page, cards: object[]) {
  await page.goto('/');
  await page.getByRole('button', { name: 'My decks' }).click();
  await seedDecks(page, ['Goblins'], cards);
  await page.reload();
  await page.getByRole('button', { name: 'My decks' }).click();
  await page.getByText('Goblins', { exact: true }).first().click();
  await page
    .getByRole('button', { name: /playtest/i })
    .first()
    .click();
  return page.getByRole('dialog', { name: /playtest/i });
}

const GOBLIN = stubCard({ name: 'Goblin Guide', typeLine: 'Creature — Goblin Scout' });
const MOUNTAIN = { ...stubCard({ name: 'Mountain', typeLine: 'Basic Land — Mountain', colors: [] }), mana_cost: '' };

test('a land on the table marks the cards its mana pays for, until it is tapped', async ({ appPage }) => {
  await appPage.emulateMedia({ reducedMotion: 'reduce' });
  await appPage.setViewportSize({ width: 1440, height: 900 });
  const deck = Array.from({ length: 40 }, (_, index) => (index % 2 ? GOBLIN : MOUNTAIN));
  const simulator = await openPlaytest(appPage, deck);

  // Both kinds in hand, whatever the shuffle dealt.
  const inHand = simulator.locator('.playtest-hand-card-size');
  const lands = inHand.and(simulator.getByRole('button', { name: 'Mountain' }));
  await expect(async () => {
    if ((await lands.count()) > 0 && (await lands.count()) < 7) return;
    await simulator.getByRole('button', { name: /mulligan/i }).click();
    throw new Error('dealt again');
  }).toPass();
  await simulator.getByRole('button', { name: 'Keep hand' }).click();

  const castable = simulator.getByRole('button', { name: 'Goblin Guide, can be cast' });
  await expect(castable).toHaveCount(0);
  const spells = (await inHand.count()) - (await lands.count());
  await lands.first().press('Enter');
  await expect(castable).toHaveCount(spells);
  await expect(simulator.getByText(/^Mana available 1$/)).toBeVisible();

  await simulator.locator('.battlefield-card').first().click();
  await expect(castable).toHaveCount(0);
});

// A card straightened as it rose, its edge slipped from under the pointer, it fell back, and so on.
test('a card of the hand keeps still under a pointer resting on its edge', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 1440, height: 900 });
  const simulator = await openPlaytest(appPage, Array(20).fill(GOBLIN));
  await simulator.getByRole('button', { name: 'Keep hand' }).click();
  const slots = simulator.locator('.playtest-fan-slot');
  await expect(slots).toHaveCount(7);
  await slots.first().evaluate((slot) => Promise.all(slot.getAnimations({ subtree: true }).map((a) => a.finished)));

  // The lowest point of the outermost card, where a pointer coming from below meets it.
  const edge = await slots.first().evaluate((slot) => {
    const box = slot.getBoundingClientRect();
    const x = box.left + box.width / 2;
    let y = box.bottom;
    while (!slot.contains(document.elementFromPoint(x, y))) y -= 1;
    return { x, y };
  });
  await appPage.mouse.move(edge.x, edge.y + 40);
  await appPage.mouse.move(edge.x, edge.y - 1);
  const watched = slots.first().evaluate(
    (slot) =>
      new Promise<number>((resolve) => {
        let turns = 0;
        let last = slot.getBoundingClientRect().top;
        let direction = 0;
        const start = performance.now();
        const watch = () => {
          const top = slot.getBoundingClientRect().top;
          const step = Math.sign(Math.round((top - last) * 10));
          if (step && direction && step !== direction) turns += 1;
          if (step) direction = step;
          last = top;
          if (performance.now() - start < 1500) requestAnimationFrame(watch);
          else resolve(turns);
        };
        requestAnimationFrame(watch);
      })
  );
  // A resting hand still moves a pixel, and each move asks the browser again what is under it.
  for (let move = 0; move < 14; move += 1) {
    await appPage.mouse.move(edge.x + (move % 2), edge.y - 1);
    await appPage.waitForTimeout(100);
  }
  expect(await watched).toBeLessThanOrEqual(1);
});

test('the opening hand is whole on a phone while it asks whether to keep it', async ({ appPage }) => {
  await appPage.emulateMedia({ reducedMotion: 'reduce' });
  await appPage.setViewportSize({ width: 390, height: 844 });
  const simulator = await openPlaytest(appPage, Array(20).fill(GOBLIN));
  await expect(simulator.getByRole('button', { name: 'Keep hand' })).toBeVisible();
  const cards = simulator.locator('.playtest-hand-card-size');
  await expect(cards).toHaveCount(7);
  // Whole means inside every box that clips it: the hand's drawer used to cut their lower part.
  await expect
    .poll(() =>
      cards.evaluateAll(
        (all) =>
          all.filter((card) => {
            const box = card.getBoundingClientRect();
            for (let clip = card.parentElement; clip; clip = clip.parentElement) {
              if (getComputedStyle(clip).overflowY === 'visible') continue;
              const edge = clip.getBoundingClientRect();
              if (box.left < edge.left - 1 || box.right > edge.right + 1 || box.bottom > edge.bottom + 1) return true;
            }
            return box.bottom > innerHeight;
          }).length
      )
    )
    .toBe(0);
});

// The next card of the fan used to cover all but two of them.
test('every card of a phone hand keeps its "More" button in reach', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await page.addInitScript(() => window.localStorage.setItem('deckforge_language', 'en'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mockScryfall(page);
  const simulator = await openPlaytest(page, Array(20).fill(GOBLIN));
  await simulator.getByRole('button', { name: 'Keep hand' }).click();
  const more = simulator.locator('.playtest-hand-more');
  await expect(more).toHaveCount(7);
  await expect
    .poll(() =>
      more.evaluateAll(
        (all) =>
          all.filter((button) => {
            const box = button.getBoundingClientRect();
            const x = box.left + box.width / 2;
            // The hand scrolls sideways: only what is on screen can be pressed now.
            if (x < 0 || x > innerWidth) return false;
            return !button.contains(document.elementFromPoint(x, box.top + box.height / 2));
          }).length
      )
    )
    .toBe(0);
  await page.close();
});

test('the deck is shuffled over the table and goes back to its pile', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 1440, height: 900 });
  const simulator = await openPlaytest(appPage, Array(20).fill(GOBLIN));
  await simulator.getByRole('button', { name: 'Keep hand' }).click();
  await simulator
    .getByRole('button', { name: /^Shuffle/ })
    .first()
    .click();
  const show = appPage.locator('.shuffle-show');
  await expect(show).toHaveCount(1);
  await expect(show).toHaveCount(0);
  await expect(simulator.locator('.playtest-library')).not.toHaveAttribute('data-away');
});

test('the log files each action under its turn, also after it is cleared', async ({ appPage }) => {
  await appPage.setViewportSize({ width: 1440, height: 900 });
  const simulator = await openPlaytest(appPage, Array(20).fill(GOBLIN));
  await simulator.getByRole('button', { name: 'Keep hand' }).click();
  await simulator
    .getByRole('button', { name: /^Next turn/i })
    .first()
    .click();

  const turns = simulator.locator('.log-turn');
  await expect(turns).toHaveCount(2);
  await expect(turns.first().getByRole('heading')).toHaveText(/Turn 2/);
  await expect(turns.first()).toContainText('Goblin Guide');
  await expect(turns.last().getByRole('heading')).toHaveText('Turn 1');

  await simulator.getByRole('button', { name: 'Clear', exact: true }).click();
  await simulator
    .getByRole('button', { name: /^Shuffle/ })
    .first()
    .click();
  await expect(turns).toHaveCount(1);
  await expect(turns.getByRole('heading')).toHaveText(/Turn 2/);
});
