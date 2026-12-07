import { expect, test, type Page } from '@playwright/test';
import { answerUntil } from './helpers.ts';

// Phase 7 as a guest: the daily goal and streak, the Today dashboard, undoing a rating, and progress backups.
// (Syncing a signed-in account needs a Supabase project; the engine is covered by src/sync/engine.test.ts.)

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
});

/** Finishes the fixture lesson "Space complexity": 15 XP and four cards. */
async function completeLesson(page: Page) {
  await page.goto('/lesson/space-complexity');
  await page.getByTestId('start-drills').click();
  await answerUntil(page, 'lesson-done');
}

test('meeting the daily goal starts a streak shown on the dashboard', async ({ page }) => {
  await page.goto('/settings');
  const goal = page.getByTestId('daily-goal');
  await goal.getByRole('button', { name: '10 XP' }).click();
  await expect(goal.getByRole('button', { name: '10 XP' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('status-goal')).toContainText('0/10 XP');
  await expect(page.getByTestId('status-streak')).toHaveAttribute('data-met', 'false');

  await completeLesson(page);
  await expect(page.getByTestId('status-goal')).toContainText('15/10 XP');
  await expect(page.getByTestId('status-streak')).toHaveText('1');
  await expect(page.getByTestId('status-streak')).toHaveAttribute('data-met', 'true');

  await page.goto('/');
  await expect(page.getByTestId('home')).toContainText('Daily goal met');
  await expect(page.getByTestId('streak-current')).toHaveText('1');
  await expect(page.getByTestId('streak-freezes')).toContainText('0 of 2 freezes');
  const today = page.getByRole('list', { name: 'Last 14 days' }).getByRole('listitem').last();
  await expect(today).toHaveAttribute('data-status', 'met');
  // A met day leaves a paw print.
  await expect(today.getByTestId('paw-print')).toBeVisible();
  const track = page.getByTestId('home-mastery').locator('li').first();
  await expect(track.getByRole('progressbar', { name: 'Lessons done' })).toHaveAttribute('aria-valuenow', '1');
  await expect(track).toContainText('4 of');
});

test('the last rating can be undone', async ({ page }) => {
  await completeLesson(page);
  await page.goto('/review');
  const counts = page.getByTestId('review-counts');
  await expect(counts).toHaveText('400');
  const first = await page.locator('[data-card-id]').getAttribute('data-card-id');
  if (first === 'space-complexity:code' || first === 'space-complexity:complexity') {
    await page.getByTestId('show-answer').click();
  } else {
    await page.keyboard.press('Space');
  }
  await page.keyboard.press('3');
  await expect(page.getByTestId('status-goal')).toContainText('16/20 XP');
  await expect(page.getByTestId('undo-rating')).toContainText('Undo Good');

  await page.keyboard.press('z');
  await expect(page.locator('[data-card-id]')).toHaveAttribute('data-card-id', first!);
  await expect(counts).toHaveText('400');
  await expect(page.getByTestId('status-goal')).toContainText('15/20 XP');
  await expect(page.getByTestId('undo-rating')).toHaveCount(0);
});

test('progress exported on one device can be imported on another', async ({ page, browser }, testInfo) => {
  await completeLesson(page);
  await page.goto('/settings');
  const download = page.waitForEvent('download');
  await page.getByTestId('export-progress').click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^keo-progress-\d{4}-\d{2}-\d{2}\.json$/);
  const path = testInfo.outputPath('backup.json');
  await file.saveAs(path);

  // A fresh browser profile: nothing done yet.
  const other = await browser.newContext();
  const fresh = await other.newPage();
  await fresh.goto('/settings');
  await expect(fresh.getByTestId('status-due')).toContainText('0 due');
  await fresh.getByTestId('import-file').setInputFiles(path);
  await expect(fresh.getByText('Backup imported').first()).toBeVisible();
  await expect(fresh.getByTestId('status-due')).toContainText('4 due');
  await expect(fresh.getByTestId('status-goal')).toContainText('15/20 XP');

  // Importing it again adds nothing.
  await fresh.getByTestId('import-file').setInputFiles(path);
  await expect(fresh.getByText('Merged nothing new.').first()).toBeVisible();
  await expect(fresh.getByTestId('status-goal')).toContainText('15/20 XP');

  // And a file that isn't a backup is refused with a reason.
  await fresh.getByTestId('import-file').setInputFiles({
    name: 'notes.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"hello": 1}'),
  });
  await expect(fresh.getByText("This isn't a valid Keo backup").first()).toBeVisible();
  await other.close();
});
