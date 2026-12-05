import { expect, type Page } from '@playwright/test';

// Drill answering shared by the lesson and review tests. Answers match the fixture drills in
// e2e/fixtures/content/dsa/dsa-complexity/.

const ORDER = ['O(1)', 'O(n)', 'O(n^2)'];

/** Answers the drill on screen (right or wrong), checks it, and continues. Returns the drill id. */
export async function answer(page: Page, correct = true): Promise<string> {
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
  // Wait for the answered card to go (the next drill remounts without feedback, or a finish screen replaces it).
  // Otherwise, on a slow machine, the next answer() can read the old card's id and click its disabled choices.
  await expect(page.locator('[data-drill-id] [role="status"]')).toHaveCount(0);
  return id;
}

/** Waits for the next drill or the screen with test id `done` (finishing saves first), and says which it is. */
export async function finished(page: Page, done: string): Promise<boolean> {
  await expect(page.locator(`[data-drill-id], [data-testid="${done}"]`).first()).toBeVisible();
  return page.getByTestId(done).isVisible();
}

export async function answerUntil(page: Page, done: string) {
  for (let i = 0; i < 12 && !(await finished(page, done)); i++) await answer(page);
  await expect(page.getByTestId(done)).toBeVisible();
}
