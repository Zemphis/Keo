import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
});

test('shell renders the sidebar, main view and status bar', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('app-shell')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Curriculum' })).toBeVisible();
  await expect(page.getByTestId('status-streak')).toBeVisible();
  await expect(page.getByTestId('status-due')).toContainText('due');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('opening a lesson renders callouts, highlighted code and math', async ({ page }) => {
  await page.goto('/');
  await page
    .getByRole('navigation', { name: 'Curriculum' })
    .getByRole('link', { name: /Big-O notation/ })
    .click();
  await expect(page).toHaveURL(/\/lesson\/big-o$/);
  await expect(page.getByRole('heading', { name: 'Big-O notation', level: 1 })).toBeVisible();
  await expect(page.locator('[data-callout="tip"]')).toContainText('Rule of thumb');
  await expect(page.locator('details[data-callout="question"]')).not.toHaveAttribute('open');
  await expect(page.locator('.katex').first()).toBeVisible();
  await expect(page.locator('[data-lang="cpp"]')).toHaveAttribute('data-highlighted', 'true');
  // The outline appears in the right panel.
  await expect(page.getByRole('complementary', { name: 'Side panel' })).toContainText('Common classes');
});

test('theme toggle switches theme and survives a reload', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('theme-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByTestId('theme-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('collapsing the sidebar is remembered', async ({ page }) => {
  await page.goto('/');
  const shell = page.getByTestId('app-shell');
  await expect(shell).toHaveAttribute('data-sidebar', 'open');
  await page.getByTestId('toggle-sidebar').click();
  await expect(shell).toHaveAttribute('data-sidebar', 'closed');
  await page.reload();
  await expect(shell).toHaveAttribute('data-sidebar', 'closed');
  await page.keyboard.press('Control+Backslash');
  await expect(shell).toHaveAttribute('data-sidebar', 'open');
});

test.describe('mobile', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('sidebar opens as a drawer and closes on Esc and on navigation', async ({ page }) => {
    await page.goto('/');
    const shell = page.getByTestId('app-shell');
    await expect(shell).toHaveAttribute('data-mobile', 'true');
    await expect(shell).toHaveAttribute('data-sidebar', 'closed');
    // The main view fills the screen (desktop's closed-panel columns must not apply).
    expect((await page.locator('main').boundingBox())?.width).toBe(375);

    await page.getByTestId('toggle-sidebar').click();
    await expect(shell).toHaveAttribute('data-sidebar', 'open');
    await expect(page.getByTestId('drawer-scrim')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(shell).toHaveAttribute('data-sidebar', 'closed');

    await page.getByTestId('toggle-sidebar').click();
    await page.getByRole('link', { name: /Hash maps/ }).click();
    await expect(page).toHaveURL(/\/lesson\/hash-maps$/);
    await expect(shell).toHaveAttribute('data-sidebar', 'closed');
  });
});

test('UI gallery loads without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
  page.on('pageerror', (err) => errors.push(err.message));
  await page.goto('/dev/ui');
  await expect(page.getByRole('heading', { name: 'UI gallery' })).toBeVisible();
  await page.getByRole('button', { name: 'Open modal' }).click();
  await expect(page.getByRole('dialog', { name: 'Delete progress?' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Success toast' }).click();
  await expect(page.getByText('Your progress is saved.', { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('logo matches the theme', async ({ page }) => {
  await page.goto('/');
  const logo = page.getByRole('banner').getByTestId('logo');
  await expect(logo.locator('img[src$="logo-dark.png"]')).toBeVisible();
  await expect(logo.locator('img[src$="logo-light.png"]')).toBeHidden();
  await page.getByTestId('theme-toggle').click();
  await expect(logo.locator('img[src$="logo-light.png"]')).toBeVisible();
  await expect(logo.locator('img[src$="logo-dark.png"]')).toBeHidden();
  // The images actually load.
  for (const img of await logo.locator('img').all()) {
    expect(await img.evaluate((el) => (el as { complete: boolean; naturalWidth: number }).naturalWidth > 0)).toBe(true);
  }
});

test('support links point to Ko-fi and open in a new tab', async ({ page }) => {
  await page.goto('/');
  const link = page.getByTestId('sidebar-sponsor');
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('href', 'https://ko-fi.com/Zemphis');
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', /noopener/);
  await page.goto('/settings');
  await expect(page.getByRole('heading', { name: 'Support Keo' })).toBeVisible();
  await expect(page.getByTestId('settings-sponsor')).toHaveAttribute('href', 'https://ko-fi.com/Zemphis');
});

test('unknown routes show not found', async ({ page }) => {
  await page.goto('/nope');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await expect(page.getByTestId('knocked-over-cat')).toBeVisible();
});

test('playful copy can be turned off', async ({ page }) => {
  await page.goto('/settings');
  await expect(page.getByTestId('playful-on')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('playful-off').click();
  await page.reload();
  await expect(page.getByTestId('playful-off')).toHaveAttribute('aria-pressed', 'true');
});

test('unknown lessons show not found', async ({ page }) => {
  await page.goto('/lesson/no-such-lesson');
  await expect(page.getByText('Page not found')).toBeVisible();
});

test('content review explains it only runs in the dev server', async ({ page }) => {
  await page.goto('/dev/review');
  await expect(page.getByText('Review mode runs in the dev server')).toBeVisible();
});
