import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { answer } from './helpers.ts';

// Accessibility (ROADMAP step 38): axe's WCAG 2.1 A/AA rules on the main screens, in both themes.

const PAGES: { name: string; path: string; ready: (page: Page) => Promise<void> }[] = [
  { name: 'home', path: '/', ready: (p) => expect(p.getByRole('heading', { name: 'Today' })).toBeVisible() },
  {
    name: 'lesson',
    path: '/lesson/big-o',
    ready: (p) => expect(p.getByRole('heading', { name: 'Big-O notation', level: 1 })).toBeVisible(),
  },
  { name: 'review', path: '/review', ready: (p) => expect(p.getByTestId('review-session')).toBeVisible() },
  { name: 'cards', path: '/cards', ready: (p) => expect(p.getByRole('heading', { level: 1 })).toBeVisible() },
  { name: 'stats', path: '/stats', ready: (p) => expect(p.getByRole('heading', { level: 1 })).toBeVisible() },
  { name: 'settings', path: '/settings', ready: (p) => expect(p.getByTestId('language-cpp')).toBeVisible() },
  { name: 'sign in', path: '/signin', ready: (p) => expect(p.getByRole('heading', { level: 1 })).toBeVisible() },
  {
    name: 'workspace',
    path: '/lesson/count-above/code',
    ready: (p) => expect(p.getByTestId('workspace')).toBeVisible(),
  },
  { name: 'not found', path: '/nowhere', ready: (p) => expect(p.getByRole('heading', { level: 1 })).toBeVisible() },
];

async function audit(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    // Syntax-highlighted code takes its colors from the highlighter's themes, checked separately.
    .exclude('.shiki')
    .analyze();
  return violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`);
}

for (const theme of ['dark', 'light'] as const) {
  test.describe(`${theme} theme`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem('keo.theme', t), theme);
    });

    for (const { name, path, ready } of PAGES) {
      test(`${name} has no WCAG A/AA violations`, async ({ page }) => {
        await page.goto(path);
        await ready(page);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        expect(await audit(page)).toEqual([]);
      });
    }

    test('a drill, answered, has no WCAG A/AA violations', async ({ page }) => {
      await page.goto('/lesson/big-o');
      await page.getByTestId('start-drills').click();
      await expect(page.locator('[data-drill-id]')).toBeVisible();
      expect(await audit(page)).toEqual([]);
      await answer(page, false);
      expect(await audit(page)).toEqual([]);
    });
  });
}
