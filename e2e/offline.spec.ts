import { expect, test } from '@playwright/test';

// Offline first (ROADMAP step 36): after the first launch the app and every lesson work with no connection, and a
// runtime stored from Settings → Offline runs code offline. Other specs block the service worker; this one needs it.
test.use({ serviceWorkers: 'allow' });

test('after the first launch, lessons open and Python runs with no connection', async ({ page, context }) => {
  await page.goto('/settings');
  // The worker installs (storing the app and lessons) and takes over the page.
  await expect(page.getByTestId('offline-app')).toContainText('Stored on this device', { timeout: 60_000 });

  // Store the Python runtime ahead of time, and choose Python.
  await page.getByTestId('download-python').click();
  await expect(page.getByTestId('offline-python')).toContainText('Stored on this device', { timeout: 120_000 });
  await page.getByTestId('language-python').click();
  await expect(page.getByTestId('language-python')).toHaveAttribute('aria-pressed', 'true');

  await context.setOffline(true);

  // A fresh start: the shell and lessons come from the device.
  await page.goto('/lesson/big-o');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.goto('/lesson/count-above/code');
  await expect(page.getByTestId('workspace')).toBeVisible();
  await expect(page.getByTestId('language-select')).toHaveValue('python');

  await page.getByRole('textbox', { name: 'Your solution to Count above' }).click();
  await page.keyboard.press('Control+A');
  await page.keyboard.insertText('def count_above(values, limit):\n    return sum(v > limit for v in values)\n');
  await page.getByTestId('submit').click();
  await expect(page.getByTestId('run-report')).toHaveAttribute('data-outcome', 'accepted');

  // C++ wasn't stored: offline, the workspace says how to get it rather than failing with a network error.
  await page.getByTestId('language-select').selectOption('cpp');
  await page.getByTestId('run').click();
  await expect(page.getByTestId('workspace')).toContainText("You're offline and the C++ compiler isn't stored");
});
