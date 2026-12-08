import { expect, test } from '@playwright/test';

// These run signed out, so they pass with or without a Supabase project in .env.local.
// Signing in for real (Google / magic link) is checked by hand; see docs/supabase-setup.md.

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
});

test('a signed-out visitor is a guest with a sign-in button', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('signin-link')).toBeVisible();
  await expect(page.getByTestId('status-sync')).toHaveAttribute('data-sync', 'guest');
});

test('guests can open first-unit lessons but later ones ask them to sign in', async ({ page }) => {
  await page.goto('/lesson/big-o');
  await expect(page.getByRole('heading', { name: 'Big-O notation', level: 1 })).toBeVisible();

  await page.goto('/lesson/hash-maps');
  const gate = page.getByTestId('signin-gate');
  await expect(gate).toContainText('Sign in to open Hash maps');
  await gate.getByRole('link', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/signin\?next=%2Flesson%2Fhash-maps$/);
  await expect(page.getByRole('heading', { name: 'Sign in to Keo' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible();

  await page.getByRole('link', { name: 'Continue as guest' }).click();
  await expect(page).toHaveURL(/\/lesson\/hash-maps$/);
});

test('the account page sends guests to sign in and back', async ({ page }) => {
  await page.goto('/account');
  await expect(page).toHaveURL(/\/signin\?next=%2Faccount$/);
});

test('a failed sign-in redirect shows the error', async ({ page }) => {
  await page.goto('/auth/callback?error=access_denied&error_description=The+user+cancelled');
  await expect(page.getByTestId('auth-callback')).toContainText('The user cancelled');
  await expect(page.getByRole('link', { name: 'Try again' })).toHaveAttribute('href', '/signin');
});

test('sign-in ignores off-site next= targets', async ({ page, baseURL }) => {
  await page.goto('/signin?next=//evil.example');
  await page.getByRole('link', { name: 'Continue as guest' }).click();
  await expect(page).toHaveURL(`${new URL(baseURL!).origin}/`);
});
