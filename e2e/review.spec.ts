import { expect, test, type Locator, type Page } from '@playwright/test';
import { answerUntil } from './helpers.ts';

// The review queue, as a guest. Finishing the fixture lesson "Space complexity" schedules its four cards: one of
// each type (basic, cloze, code recall, complexity recall).

async function completeSpaceComplexity(page: Page) {
  await page.goto('/lesson/space-complexity');
  await page.getByTestId('start-drills').click();
  await answerUntil(page, 'lesson-done');
  await expect(page.getByTestId('lesson-done')).toContainText('4 cards added to your reviews');
  await expect(page.getByTestId('status-due')).toContainText('4 due');
}

/**
 * Presses Space to show the answer. The card's key handler is attached just after it first renders, so a press that
 * lands before that is retried.
 */
async function pressUntilRevealed(page: Page, card: Locator) {
  await expect(async () => {
    if ((await card.getAttribute('data-revealed')) !== 'true') await page.keyboard.press('Space');
    await expect(card).toHaveAttribute('data-revealed', 'true', { timeout: 1000 });
  }).toPass();
}

/** Answers the card on screen through its own input, shows the answer and checks the type-specific feedback. */
async function revealCard(page: Page): Promise<string> {
  // Right after a rating the rated card can still be on screen (revealed) while the review saves: wait for the next
  // one, or a slow runner reads the old card's id and waits for parts it doesn't show any more.
  const next = page.locator('[data-card-id][data-revealed="false"]');
  await expect(next).toHaveCount(1);
  const id = (await next.getAttribute('data-card-id')) ?? '';
  const card = page.locator('[data-card-id]');
  switch (id) {
    case 'space-complexity:code':
      await page.getByRole('textbox', { name: 'Your code' }).click();
      await page.keyboard.type('long long s = 0;\nfor (int x : v) s += x;');
      await page.keyboard.press('Control+Enter');
      await expect(card).toContainText('Matches the reference');
      break;
    case 'space-complexity:complexity': {
      const [time, space] = await card.getByRole('textbox').all();
      await time.fill('n');
      await space.fill('O(n)');
      await space.press('Enter');
      await expect(time).toHaveAttribute('data-mark', 'right');
      await expect(space).toHaveAttribute('data-mark', 'wrong');
      break;
    }
    case 'space-complexity:cloze':
      await expect(card.locator('[data-cloze="hidden"]')).toHaveText('[…]');
      await pressUntilRevealed(page, card);
      await expect(card.locator('[data-cloze="shown"]')).toHaveText('O(n)');
      break;
    default:
      await pressUntilRevealed(page, card);
  }
  await expect(card).toHaveAttribute('data-revealed', 'true');
  return id;
}

test('reviewing every card type, then the history, browser and stats', async ({ page }) => {
  await completeSpaceComplexity(page);
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: /Review/ })
    .click();

  const seen: string[] = [];
  for (let i = 0; i < 4; i++) {
    seen.push(await revealCard(page));
    if (i === 0) {
      // History of a card not reviewed before.
      await page.getByTestId('card-history-button').click();
      await expect(page.getByTestId('card-history')).toContainText('Not reviewed yet');
      await page.keyboard.press('Escape');
    }
    await page.keyboard.press('4'); // Easy: graduates the card, so the session ends after four reviews.
    if (i < 3) await expect(page.locator(`[data-card-id="${seen[i]}"]`)).toHaveCount(0);
  }
  expect(seen.sort()).toEqual([
    'space-complexity:basic',
    'space-complexity:cloze',
    'space-complexity:code',
    'space-complexity:complexity',
  ]);

  await expect(page.getByTestId('review-done')).toBeVisible();
  await expect(page.getByTestId('session-reviewed')).toHaveText('4 reviews');
  await expect(page.getByTestId('session-xp')).toHaveText('+4 XP');
  await expect(page.getByTestId('status-due')).toContainText('0 due');
  await expect(page.getByTestId('status-goal')).toContainText('19/20 XP'); // 15 for the lesson + 4 reviews

  // Progress survives a reload: nothing is due any more.
  await page.reload();
  await expect(page.getByTestId('review-done')).toContainText('All caught up');
  await expect(page.getByTestId('sleeping-cat')).toBeVisible();

  await page.goto('/cards');
  await expect(page.getByTestId('card-table').locator('tbody tr')).toHaveCount(4);
  await page.getByRole('button', { name: 'Sum the ints in a vector v.' }).click();
  await expect(page.getByTestId('card-history')).toContainText('Easy');
  await page.keyboard.press('Escape');

  await page.goto('/stats');
  await expect(page.getByTestId('stats-today')).toHaveText('4');
});

test('a learning card comes back in the same session', async ({ page }) => {
  await completeSpaceComplexity(page);
  await page.goto('/review');
  const first = await revealCard(page);
  await page.keyboard.press('1'); // Again: back in a minute
  // Three more cards, then the missed one again (shown early: nothing else is left).
  for (let i = 0; i < 3; i++) {
    await expect(page.locator(`[data-card-id="${first}"]`)).toHaveCount(0);
    await revealCard(page);
    await page.keyboard.press('4');
  }
  await expect(page.locator(`[data-card-id="${first}"]`)).toBeVisible();
  await expect(page.getByTestId('review-counts')).toContainText('1');
});

test('the daily new-card limit applies', async ({ page }) => {
  await completeSpaceComplexity(page);
  await page.goto('/settings');
  await page.getByLabel('New cards per day').fill('2');
  await page.getByRole('button', { name: 'Save limits' }).click();
  await expect(page.getByTestId('status-due')).toContainText('2 due');

  await page.goto('/review');
  for (let i = 0; i < 2; i++) {
    await revealCard(page);
    await page.keyboard.press('4');
  }
  await expect(page.getByTestId('review-done')).toContainText('2 new cards are waiting: the limit is 2 a day.');

  // The limit is kept across reloads (a guest's settings live in localStorage).
  await page.goto('/settings');
  await expect(page.getByLabel('New cards per day')).toHaveValue('2');
});
