import { expect, test } from '@playwright/test';

// Keyboard-first navigation (ROADMAP step 37): go-to shortcuts, the shortcuts overlay, the skip link, focus after
// navigating, and the curriculum tree's arrow keys.

test('go-to shortcuts and the shortcuts overlay', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible();

  await page.keyboard.press('Shift+Slash'); // ?
  const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Go to Review');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  await page.keyboard.press('g');
  await page.keyboard.press('r');
  await expect(page).toHaveURL(/\/review$/);
  // Focus moved to the new page, so Tab continues from there.
  await expect(page.locator('main')).toBeFocused();

  await page.keyboard.press('g');
  await page.keyboard.press('s');
  await expect(page).toHaveURL(/\/stats$/);
  await page.keyboard.press('Control+Comma');
  await expect(page).toHaveURL(/\/settings$/);

  // Typing in a field isn't a shortcut.
  await page.getByRole('spinbutton').first().focus();
  await page.keyboard.press('g');
  await page.keyboard.press('h');
  await expect(page).toHaveURL(/\/settings$/);

  // The status bar's button opens the overlay too.
  await page.getByTestId('shortcuts-button').click();
  await expect(dialog).toBeVisible();
});

test('the skip link and the curriculum tree', async ({ page, browserName }) => {
  await page.goto('/lesson/big-o');
  await expect(page.getByRole('heading', { name: 'Big-O notation', level: 1 })).toBeVisible();

  // The first Tab stop skips to the page. WebKit, like Safari and the macOS app, Tabs only between form fields by
  // default (macOS users reach links with Option+Tab or the "Keyboard navigation" setting, which Playwright's WebKit
  // can't simulate), so there the link is focused directly.
  const skip = page.getByRole('link', { name: 'Skip to content' });
  if (browserName === 'webkit') await skip.focus();
  else await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
  await skip.press('Enter');
  await expect(page.locator('main')).toBeFocused();

  // The tree is one Tab stop, on the open lesson; arrows move within it.
  const tree = page.getByRole('navigation', { name: 'Curriculum' });
  const current = tree.getByRole('link', { name: /Big-O notation/ });
  await expect(current).toHaveAttribute('tabindex', '0');
  await expect(tree.locator('[data-tree-row][tabindex="0"]')).toHaveCount(1);
  await current.focus();
  await page.keyboard.press('ArrowDown');
  await expect(tree.getByRole('link', { name: /Space complexity/ })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/lesson\/space-complexity$/);
});
