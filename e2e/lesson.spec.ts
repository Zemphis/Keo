import { expect, test, type Page } from '@playwright/test';

// The lesson player and unit test-out, as a guest (progress in IndexedDB; each test gets a fresh browser context).
// Answers match the fixture drills in e2e/fixtures/content/dsa/dsa-complexity/.

const ORDER = ['O(1)', 'O(n)', 'O(n^2)'];

/** Answers the drill on screen (right or wrong), checks it, and continues. Returns the drill id. */
async function answer(page: Page, correct = true): Promise<string> {
  const card = page.locator('[data-drill-id]');
  const id = (await card.getAttribute('data-drill-id')) ?? '';
  switch (id) {
    case 'big-o:check':
    case 'space-complexity:check':
      await card.getByRole('radio', { name: correct ? 'O(1)' : 'O(n)' }).click();
      break;
    case 'big-o:blank':
      await card.getByLabel('Blank 1').fill(correct ? ' Linear ' : 'constant');
      break;
    case 'big-o:order':
      // Bubble lines up with the ↑ buttons until sorted. A wrong answer keeps the shuffled (never solved) order.
      for (let guard = 0; correct && guard < 10; guard++) {
        const lines = await card.locator('li code').allTextContents();
        const i = lines.findIndex((l, k) => k > 0 && ORDER.indexOf(lines[k - 1]) > ORDER.indexOf(l));
        if (i < 0) break;
        await card.getByRole('button', { name: `Move line ${i + 1} up` }).click();
      }
      break;
    case 'big-o:output':
      await card.getByLabel('Output').fill(correct ? '3' : '4');
      break;
    case 'big-o:pick':
      await card.getByRole('radio', { name: correct ? 'O(n^2)' : 'O(n)', exact: true }).click();
      break;
    default:
      throw new Error(`no answer for drill ${id}`);
  }
  await page.getByTestId('drill-check').click();
  await expect(card.getByRole('status')).toContainText(correct ? 'Correct' : 'Not quite');
  await page.getByTestId('drill-continue').click();
  return id;
}

/** Waits for the next drill or the screen with test id `done` (finishing saves first), and says which it is. */
async function finished(page: Page, done: string): Promise<boolean> {
  await expect(page.locator(`[data-drill-id], [data-testid="${done}"]`).first()).toBeVisible();
  return page.getByTestId(done).isVisible();
}

async function answerUntil(page: Page, done: string) {
  for (let i = 0; i < 12 && !(await finished(page, done)); i++) await answer(page);
  await expect(page.getByTestId(done)).toBeVisible();
}

const lessonLink = (page: Page, name: RegExp) =>
  page.getByRole('navigation', { name: 'Curriculum' }).getByRole('link', { name });

test('completing a lesson: missed drills come back, XP and cards are awarded, practice is free', async ({ page }) => {
  await page.goto('/lesson/big-o');
  await page.getByTestId('start-drills').click();
  await expect(page.getByTestId('lesson-player')).toHaveAttribute('data-view', 'drill');
  await expect(lessonLink(page, /Big-O notation/)).toHaveAttribute('data-status', 'in_progress');

  const missed = await answer(page, false);
  const seen: string[] = [];
  while (seen.length < 10 && !(await finished(page, 'lesson-done'))) seen.push(await answer(page));
  // The missed drill came back last, after the other four.
  expect(seen).toHaveLength(5);
  expect(seen.at(-1)).toBe(missed);

  await expect(page.getByTestId('xp-earned')).toHaveText('+10 XP'); // no bonus: one drill was missed
  await expect(page.getByTestId('lesson-done')).toContainText('1 card added to your reviews');
  await expect(lessonLink(page, /Big-O notation/)).toHaveAttribute('data-status', 'done');
  await expect(page.getByTestId('status-goal')).toContainText('10/20 XP');
  await expect(page.getByTestId('next-lesson')).toHaveText('Next: Space complexity');

  // Completed lessons offer practice, which awards nothing.
  await page.reload();
  await page.getByTestId('start-drills').click();
  await expect(page.getByText('Practice', { exact: true })).toBeVisible();
  await answerUntil(page, 'lesson-done');
  await expect(page.getByTestId('lesson-done')).toContainText('Practice complete');
  await expect(page.getByTestId('status-goal')).toContainText('10/20 XP');
});

test('a perfect lesson earns the bonus', async ({ page }) => {
  await page.goto('/lesson/space-complexity');
  await page.getByTestId('start-drills').click();
  await answerUntil(page, 'lesson-done');
  await expect(page.getByTestId('xp-earned')).toHaveText('+15 XP');
});

test('drills resume where the learner left off', async ({ page }) => {
  await page.goto('/lesson/big-o');
  await page.getByTestId('start-drills').click();
  const first = await answer(page);
  await expect(page.getByRole('progressbar', { name: 'Drills answered' })).toHaveAttribute('aria-valuenow', '1');

  await page.reload();
  await expect(page.getByTestId('lesson-player')).toHaveAttribute('data-view', 'drill');
  await expect(page.getByRole('progressbar', { name: 'Drills answered' })).toHaveAttribute('aria-valuenow', '1');
  await expect(page.locator('[data-drill-id]')).not.toHaveAttribute('data-drill-id', first);

  // Going back to the notes keeps the place.
  await page.getByRole('navigation', { name: 'Lesson steps' }).getByRole('button', { name: /Learn/ }).click();
  await expect(page.getByTestId('start-drills')).toHaveText('Continue drills (1/5)');
});

test('passing a unit test-out marks its lessons done', async ({ page }) => {
  await page.goto('/lesson/big-o');
  await page.getByTestId('test-out-link').click();
  await expect(page).toHaveURL(/\/unit\/dsa-complexity\/test-out$/);
  await expect(page.getByText('3 questions')).toBeVisible(); // 2 from Big-O, 1 from Space complexity
  await page.getByTestId('start-test-out').click();
  await answerUntil(page, 'test-out-passed');
  await expect(page.getByTestId('test-out-passed')).toContainText('+10 XP');
  await expect(lessonLink(page, /Big-O notation/)).toHaveAttribute('data-status', 'done');
  await expect(lessonLink(page, /Space complexity/)).toHaveAttribute('data-status', 'done');
});

test('a wrong answer ends a test-out that allows no mistakes', async ({ page }) => {
  await page.goto('/unit/dsa-complexity/test-out');
  await page.getByTestId('start-test-out').click();
  await answer(page, false);
  await expect(page.getByTestId('test-out-failed')).toBeVisible();
  await expect(lessonLink(page, /Big-O notation/)).toHaveAttribute('data-status', 'available');
});
