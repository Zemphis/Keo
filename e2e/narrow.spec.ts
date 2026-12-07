import { expect, test, type Page } from '@playwright/test';
import { answerUntil } from './helpers.ts';

// Small windows (ROADMAP step 40): lessons, drills and review work in a half-screen or phone-width window; the coding
// workspace goes side by side only when it has room.

/** Nothing on the page is wider than the window (no sideways scrolling of the page itself). */
async function fitsWidth(page: Page) {
  const overflow = (await page.evaluate(`(() => {
    const main = document.querySelector('main');
    return { page: document.documentElement.scrollWidth - innerWidth, main: main.scrollWidth - main.clientWidth };
  })()`)) as { page: number; main: number };
  expect(overflow.page).toBeLessThanOrEqual(0);
  expect(overflow.main).toBeLessThanOrEqual(0);
}

test.describe('half-screen window', () => {
  test.use({ viewport: { width: 960, height: 720 } });

  test('the side panel opens over the page, and the workspace stacks its panes', async ({ page }) => {
    await page.goto('/lesson/big-o');
    await expect(page.getByRole('heading', { name: 'Big-O notation', level: 1 })).toBeVisible();
    const shell = page.getByTestId('app-shell');
    await expect(shell).toHaveAttribute('data-compact', 'true');
    // The sidebar stays docked; the outline panel starts closed and opens as a drawer.
    await expect(shell).toHaveAttribute('data-sidebar', 'open');
    await expect(shell).toHaveAttribute('data-right', 'closed');
    await page.getByTestId('toggle-right').click();
    await expect(page.getByRole('complementary', { name: 'Side panel' })).toContainText('Common classes');
    await expect(page.getByTestId('drawer-scrim')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(shell).toHaveAttribute('data-right', 'closed');
    await fitsWidth(page);

    await page.goto('/lesson/count-above/code');
    const workspace = page.getByTestId('workspace');
    await expect(workspace).toHaveAttribute('data-layout', 'stacked');
    await expect(workspace).toContainText('Widen the window');
    const tabs = page.getByRole('tablist', { name: 'Workspace' });
    await tabs.getByRole('tab', { name: 'Code' }).click();
    await expect(page.getByRole('textbox', { name: 'Your solution to Count above' })).toBeVisible();
    await tabs.getByRole('tab', { name: 'Code' }).press('ArrowRight');
    await expect(tabs.getByRole('tab', { name: 'Result' })).toHaveAttribute('aria-selected', 'true');
    await expect(tabs.getByRole('tab', { name: 'Result' })).toBeFocused();

    // Hiding the sidebar makes room to go side by side.
    await page.keyboard.press('Control+Backslash');
    await expect(workspace).toHaveAttribute('data-layout', 'split');
  });
});

test.describe('phone-width window', () => {
  test.use({ viewport: { width: 400, height: 760 } });

  test('a lesson, its drills and a review fit without sideways scrolling', async ({ page }) => {
    await page.goto('/lesson/space-complexity');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await fitsWidth(page);
    await page.getByTestId('start-drills').click();
    await expect(page.locator('[data-drill-id]')).toBeVisible();
    await fitsWidth(page);
    await answerUntil(page, 'lesson-done');
    await fitsWidth(page);

    await page.goto('/review');
    const card = page.locator('[data-card-id]');
    await expect(card).toBeVisible();
    await fitsWidth(page);
    await expect(async () => {
      if ((await card.first().getAttribute('data-revealed')) !== 'true') await page.keyboard.press('Space');
      await expect(card.first()).toHaveAttribute('data-revealed', 'true', { timeout: 1000 });
    }).toPass();
    // The rating buttons are on screen and usable.
    const good = page.getByRole('button', { name: /Good/ });
    await expect(good).toBeInViewport();
    await fitsWidth(page);
  });
});
