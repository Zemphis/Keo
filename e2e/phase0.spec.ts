import { expect, test, type Page } from '@playwright/test';

async function runSample(page: Page, sample: string) {
  await page.getByRole('button', { name: sample }).click();
  await page.getByRole('button', { name: 'Compile & run' }).click();
  await expect(page.getByRole('button', { name: 'Compile & run' })).toBeEnabled();
  return page.getByTestId('cpp-result');
}

test('C++ runner: compiles, runs, and handles failures', async ({ page }) => {
  await page.goto('/dev');

  const ok = await runSample(page, 'STL demo');
  await expect(ok).toHaveAttribute('data-status', 'ok');
  await expect(page.getByTestId('cpp-stdout')).toHaveText('sorted: 1 3 3 5 5 9\ndistinct: 4\n');

  await expect(await runSample(page, 'Compile error')).toHaveAttribute('data-status', 'compile_error');
  await expect(await runSample(page, 'Runtime error')).toHaveAttribute('data-status', 'runtime_error');
  await expect(await runSample(page, 'Infinite loop (timeout)')).toHaveAttribute('data-status', 'timeout');
  await expect(await runSample(page, 'Output flood')).toHaveAttribute('data-status', 'output_limit');

  // The compiler survives a killed program: a normal run still works afterwards.
  await expect(await runSample(page, 'STL demo')).toHaveAttribute('data-status', 'ok');
});

test('FSRS demo: grading a card schedules it', async ({ page }) => {
  await page.goto('/dev');
  await page.getByRole('button', { name: 'Show answer' }).click();
  await page.getByRole('button', { name: /^Good/ }).click();
  await expect(page.getByText(/#1 Good → due in 10m \(Learning\)/)).toBeVisible();
});
