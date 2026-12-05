import { expect, test, type Page } from '@playwright/test';
import { answer, answerUntil, finished } from './helpers.ts';

// The lesson player and unit test-out, as a guest (progress in IndexedDB; each test gets a fresh browser context).
// Answers match the fixture drills in e2e/fixtures/content/dsa/dsa-complexity/.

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
  await expect(page.getByTestId('lesson-done').getByTestId('paw-print')).toBeVisible();
  await expect(lessonLink(page, /Big-O notation/)).toHaveAttribute('data-status', 'done');
  await expect(page.getByTestId('status-goal')).toContainText('10/20 XP');
  await expect(page.getByTestId('next-lesson')).toHaveText('Next: Space complexity');

  // Completed lessons offer practice, which awards nothing.
  await page.reload();
  await page.getByTestId('start-drills').click();
  await expect(page.getByTestId('lesson-player').getByText('Practice', { exact: true })).toBeVisible();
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
