import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { answerUntil } from './helpers.ts';

// The core loop end to end (ROADMAP step 42), signed in for real against a local Supabase stack: sign in → lesson →
// drills → code → review → sync, then a second device (a fresh browser context) signs in and sees all of it.
//
// Runs only when pointed at Keo's local stack (docs/supabase-setup.md, "Core-loop e2e"):
//   KEO_E2E_SUPABASE_URL       e.g. http://127.0.0.1:55321
//   KEO_E2E_SUPABASE_ANON_KEY  the stack's anon (publishable) key, from `npx supabase status`
//   KEO_E2E_MAILPIT_URL        optional, default http://127.0.0.1:55324 (the stack's mail server)
// Each run signs up a new address, so runs don't interfere.

const API = process.env.KEO_E2E_SUPABASE_URL ?? '';
const ANON = process.env.KEO_E2E_SUPABASE_ANON_KEY ?? '';
const MAIL = process.env.KEO_E2E_MAILPIT_URL ?? 'http://127.0.0.1:55324';

test.skip(!API || !ANON, 'set KEO_E2E_SUPABASE_URL and KEO_E2E_SUPABASE_ANON_KEY to run against a local stack');
// Two devices, a lesson, a Python solve and the sync between them.
test.setTimeout(300_000);
// Each test gets its own browser contexts; the service worker isn't part of this loop.
test.use({ serviceWorkers: 'block' });

test.beforeAll(async ({ request }) => {
  // Never sign up test users anywhere but a local stack, and only one with Keo's tables: another project's stack can
  // run on the same machine.
  if (!['127.0.0.1', 'localhost'].includes(new URL(API).hostname))
    throw new Error(`KEO_E2E_SUPABASE_URL must be a local stack, not ${API}`);
  const res = await request.get(`${API}/rest/v1/review_log?select=user_id&limit=0`, { headers: { apikey: ANON } });
  if (!res.ok())
    throw new Error(
      `${API} doesn't look like Keo's local stack (review_log: HTTP ${res.status()}). Run \`npx supabase start\` in this repo.`,
    );
});

interface MailpitList {
  messages: { ID: string; Created: string; To: { Address: string }[] }[];
}

/** The sign-in code from the newest email to `email` sent after `since`, from the stack's mail server. */
async function mailedCode(request: APIRequestContext, email: string, since: number): Promise<string> {
  let code = '';
  await expect
    .poll(
      async () => {
        const list = (await (
          await request.get(`${MAIL}/api/v1/search`, { params: { query: `to:"${email}"` } })
        ).json()) as MailpitList;
        const msg = list.messages.find((m) => Date.parse(m.Created) >= since - 1000);
        if (!msg) return '';
        const body = (await (await request.get(`${MAIL}/api/v1/message/${msg.ID}`)).json()) as { Text: string };
        code = /code in Keo:\s*(\d{6,10})/.exec(body.Text)?.[1] ?? '';
        return code;
      },
      { message: `a sign-in email to ${email}`, timeout: 30_000 },
    )
    .not.toBe('');
  return code;
}

async function signIn(page: Page, request: APIRequestContext, email: string) {
  await page.goto('/signin');
  const since = Date.now();
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button', { name: 'Email me a sign-in link' }).click();
  await expect(page.getByRole('status')).toContainText(email);
  await page.getByLabel('Code').fill(await mailedCode(request, email, since));
  await page.getByRole('button', { name: 'Sign in with code' }).click();
  await expect(page.getByTestId('account-link')).toBeVisible();
}

/** Sends whatever is waiting and waits until nothing is left to send. */
async function synced(page: Page) {
  const sync = page.getByTestId('status-sync');
  await expect(sync).toBeVisible();
  await sync.click();
  await expect(sync).toHaveAttribute('data-sync', 'synced');
}

const SOLUTION = 'def count_above(values, limit):\n    return sum(v > limit for v in values)\n';

test('progress made on one device shows up on another', async ({ browser, request }) => {
  const email = `keo-e2e-${Date.now()}@example.test`;

  // Device 1 ----------------------------------------------------------------------------------------------------
  const one = await browser.newContext();
  const a = await one.newPage();
  await signIn(a, request, email);

  // Settings sync too: solve in Python.
  await a.goto('/settings');
  await a.getByTestId('language-python').click();
  await expect(a.getByTestId('language-python')).toHaveAttribute('aria-pressed', 'true');

  // Lesson and drills: four cards join the review queue.
  await a.goto('/lesson/space-complexity');
  await a.getByTestId('start-drills').click();
  await answerUntil(a, 'lesson-done');
  await expect(a.getByTestId('lesson-done')).toContainText('4 cards added to your reviews');

  // Code.
  await a.goto('/lesson/count-above/code');
  await expect(a.getByTestId('language-select')).toHaveValue('python');
  await a.getByRole('textbox', { name: 'Your solution to Count above' }).click();
  await a.keyboard.press('Control+A');
  await a.keyboard.insertText(SOLUTION);
  await a.getByTestId('submit').click();
  await expect(a.getByTestId('run-report')).toHaveAttribute('data-outcome', 'accepted');

  // Review one card.
  await a.goto('/review');
  await a.getByTestId('show-answer').click();
  await a.getByTestId('rate-good').click();
  await expect(a.getByTestId('status-due')).toContainText('3 due');

  await synced(a);
  const goal = (await a.getByTestId('status-goal').textContent())?.trim();
  expect(goal).toMatch(/^\d+\/\d+ XP$/);

  // Device 2: a fresh browser, same account ---------------------------------------------------------------------
  const two = await browser.newContext();
  const b = await two.newPage();
  await signIn(b, request, email);
  await synced(b);

  await expect(b.getByTestId('status-goal')).toHaveText(goal!);
  await expect(b.getByTestId('status-due')).toContainText('3 due');
  const tree = b.getByRole('navigation', { name: 'Curriculum' });
  await expect(tree.getByRole('link', { name: /Space complexity/ })).toHaveAttribute('data-status', 'done');

  await b.goto('/lesson/count-above/code');
  await expect(b.getByTestId('language-select')).toHaveValue('python');
  await expect(b.getByTestId('solved-badge')).toBeVisible();
  await expect(b.getByRole('textbox', { name: 'Your solution to Count above' })).toContainText(
    'sum(v > limit for v in values)',
  );

  await b.goto('/cards');
  await expect(b.getByTestId('card-table').locator('tbody tr')).toHaveCount(4);
  await b.goto('/stats');
  await expect(b.getByTestId('stats-today')).toHaveText('1');

  await one.close();
  await two.close();
});
