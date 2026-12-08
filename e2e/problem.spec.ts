import { expect, test, type Page } from '@playwright/test';

// The problem workspace, as a guest (each test gets a fresh browser context). The fixture lesson "Count above"
// (e2e/fixtures/content/practice/) asks for countAbove(values, limit): how many values are greater than limit.

// The first test checks the service worker stores the toolchain.
test.use({ serviceWorkers: 'allow' });

const SOLUTION = `int countAbove(const vector<int>& values, int limit) {
    int n = 0;
    for (int v : values)
        if (v > limit) ++n;
    return n;
}`;

/** Replaces the editor's code (insertText skips the editor's bracket auto-closing). */
async function setCode(page: Page, code: string) {
  await page.getByRole('textbox', { name: 'Your solution to Count above' }).click();
  await page.keyboard.press('Control+A');
  await page.keyboard.insertText(code);
}

/** Runs or submits and waits for the report. */
async function go(page: Page, mode: 'run' | 'submit') {
  await page.getByTestId(mode).click();
  const report = page.getByTestId('run-report');
  await expect(report).toHaveAttribute('data-mode', mode);
  await expect(page.getByTestId(mode)).toBeEnabled();
  return report;
}

test('running, compile errors, submitting and the rewards of a first solve', async ({ page }) => {
  await page.goto('/lesson/count-above/code');
  await expect(page.getByTestId('workspace')).toBeVisible();
  await expect(page.getByTestId('testcases')).toContainText('values = [1, 5, 7]');

  // The starter returns 0: example 1 fails, example 2 (empty list) passes.
  const starter = await go(page, 'run');
  await expect(starter).toHaveAttribute('data-outcome', 'wrong_answer');
  await expect(starter).toContainText('1 / 2 tests passed');
  await expect(page.getByTestId('test-detail')).toHaveAttribute('data-verdict', 'failed');
  await expect(page.getByTestId('actual')).toHaveText('0');

  // A compile error points at the learner's own line.
  await setCode(page, 'int countAbove(const vector<int>& values, int limit) {\n  oops;\n  return 0;\n}');
  const broken = await go(page, 'run');
  await expect(broken).toHaveAttribute('data-outcome', 'compile_error');
  await expect(page.getByTestId('diagnostics').getByRole('button', { name: 'Line 2:3' })).toBeVisible();
  await expect(page.getByTestId('diagnostics')).toContainText("use of undeclared identifier 'oops'");

  // A program that never finishes a test is stopped by the per-test time limit. (`while (true)`: clang may delete
  // a loop whose condition can change and that has no side effects.)
  await setCode(
    page,
    'int countAbove(const vector<int>& values, int limit) {\n  if (values.empty()) while (true) {}\n  return 2;\n}',
  );
  const slow = await go(page, 'run');
  await expect(slow).toHaveAttribute('data-outcome', 'timeout');
  await expect(page.getByTestId('test-detail')).toHaveAttribute('data-verdict', 'timeout');

  // Solving it: every test passes, XP is awarded, the solution unlocks and the problem joins the reviews.
  await setCode(page, SOLUTION);
  const solved = await go(page, 'submit');
  await expect(solved).toHaveAttribute('data-outcome', 'accepted');
  await expect(solved).toContainText('5 / 5 tests passed');
  await expect(page.getByTestId('reward-xp')).toHaveText('+15 XP');
  await expect(page.getByTestId('reward')).toContainText('Comes back for review in');
  await expect(page.getByTestId('solved-badge')).toBeVisible();
  await page.getByTestId('tab-solution').click();
  await expect(page.getByTestId('solution')).toContainText('Reference solution');

  // The code is saved, and the lesson shows the Code step as done.
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Your solution to Count above' })).toContainText(
    'if (v > limit) ++n;',
  );
  await page.goto('/lesson/count-above');
  await expect(page.getByTestId('step-code')).toHaveAttribute('data-state', 'done');

  // The service worker cached the toolchain for the next visit. The biggest files (74 MB, 20 MB) can still be being
  // written to the cache when the run finishes, so keep checking for a while.
  // (Scripts run in the page are strings: the e2e TypeScript project has no DOM types.)
  await expect
    .poll(
      () =>
        page.evaluate(`(async () => {
          const keys = await (await caches.open('keo-toolchain-v1')).keys();
          return keys.map((r) => new URL(r.url).pathname);
        })()`) as Promise<string[]>,
      { timeout: 60_000 },
    )
    .toEqual(expect.arrayContaining([expect.stringMatching(/\/assets\/llvm\.core-.*\.wasm$/), '/toolchain/stl.h.pch']));
});

test('hints come one at a time, and giving up shows the solution', async ({ page }) => {
  await page.goto('/lesson/count-above/code');
  await page.getByTestId('tab-solution').click();
  await expect(page.getByTestId('solution-locked')).toContainText('Submit at least once');

  await page.getByTestId('tab-hints').click();
  for (let i = 1; i <= 3; i++) {
    await page.getByTestId('reveal-hint').click();
    await expect(page.getByTestId(`hint-${i}`)).toBeVisible();
  }
  await expect(page.getByTestId('reveal-hint')).toHaveCount(0);
  await expect(page.getByTestId('tab-hints')).toContainText('3/3');

  await page.getByTestId('tab-solution').click();
  await page.getByTestId('give-up').click();
  await page.getByTestId('confirm-give-up').click();
  await expect(page.getByTestId('solution')).toContainText('Reference solution');

  // Solving it afterwards earns no XP.
  await setCode(page, SOLUTION);
  const solved = await go(page, 'submit');
  await expect(solved).toHaveAttribute('data-outcome', 'accepted');
  await expect(page.getByTestId('reward-xp')).toHaveCount(0);
});

test('a solved problem comes back in the review queue to re-solve from scratch', async ({ page }) => {
  await page.goto('/lesson/count-above/code');
  await setCode(page, SOLUTION);
  await expect(await go(page, 'submit')).toHaveAttribute('data-outcome', 'accepted');

  // Fast-forward: make the problem due now.
  await page.evaluate(`(async () => {
    const db = await new Promise((resolve, reject) => {
      const r = indexedDB.open('keo');
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    const tx = db.transaction('card_states', 'readwrite');
    const store = tx.objectStore('card_states');
    const get = store.get(['guest', 'count-above:problem']);
    get.onsuccess = () => store.put({ ...get.result, due: new Date(Date.now() - 60000).toISOString() });
    await new Promise((resolve) => (tx.oncomplete = resolve));
    db.close();
  })()`);

  await page.goto('/review');
  await expect(page.getByTestId('problem-item')).toContainText('Count above');
  await page.getByTestId('resolve').click();
  await expect(page).toHaveURL(/\/lesson\/count-above\/code\?resolve=1$/);
  await expect(page.getByTestId('resolve-banner')).toBeVisible();
  // Back to the starter, with the earlier solution hidden.
  await expect(page.getByRole('textbox', { name: 'Your solution to Count above' })).toContainText('return 0;');
  await page.getByTestId('tab-solution').click();
  await expect(page.getByTestId('solution-locked')).toBeVisible();

  await setCode(page, SOLUTION);
  await expect(await go(page, 'submit')).toHaveAttribute('data-outcome', 'accepted');
  await expect(page.getByTestId('reward-xp')).toHaveText('+5 XP');
  await expect(page).toHaveURL(/\/lesson\/count-above\/code$/);
  await page.getByTestId('back-to-reviews').click();
  await expect(page.getByTestId('review-done')).toBeVisible();
});

test('solving in Python: the language setting, Python errors, and code kept per language', async ({ page }) => {
  // Choose Python in Settings; the problem then opens in Python.
  await page.goto('/settings');
  await page.getByTestId('language-python').click();
  await expect(page.getByTestId('language-python')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/lesson/count-above');
  await expect(page.getByText('Not in Python yet')).toBeVisible();
  await page.goto('/lesson/count-above/code');
  await expect(page.getByTestId('language-select')).toHaveValue('python');
  await expect(page.getByTestId('testcases')).toContainText('def count_above(values: list[int], limit: int) -> int');

  // A syntax error points at the learner's line.
  await setCode(page, 'def count_above(values, limit)\n    return 0\n');
  const broken = await go(page, 'run');
  await expect(broken).toHaveAttribute('data-outcome', 'compile_error');
  await expect(broken).toContainText('Syntax error');
  await expect(page.getByTestId('diagnostics').getByRole('button', { name: 'Line 1:31' })).toBeVisible();

  // A crash shows the learner's traceback.
  await setCode(page, 'def count_above(values, limit):\n    return values[10]\n');
  const crashed = await go(page, 'run');
  await expect(crashed).toHaveAttribute('data-outcome', 'runtime_error');
  await expect(crashed).toContainText('IndexError');

  // An endless loop is stopped, and the next run gets a fresh interpreter.
  await setCode(page, 'def count_above(values, limit):\n    while True:\n        pass\n');
  await expect(await go(page, 'run')).toHaveAttribute('data-outcome', 'timeout');

  await setCode(page, 'def count_above(values, limit):\n    return sum(v > limit for v in values)\n');
  const solved = await go(page, 'submit');
  await expect(solved).toHaveAttribute('data-outcome', 'accepted');
  await expect(page.getByTestId('reward-xp')).toHaveText('+15 XP');

  // C++ has its own code (the starter) and the problem stays solved; switching back restores the Python.
  await page.getByTestId('language-select').selectOption('cpp');
  await expect(page.getByRole('textbox', { name: 'Your solution to Count above' })).toContainText('return 0;');
  await expect(page.getByTestId('solved-badge')).toBeVisible();
  await page.getByTestId('language-select').selectOption('python');
  await expect(page.getByRole('textbox', { name: 'Your solution to Count above' })).toContainText(
    'sum(v > limit for v in values)',
  );
});
