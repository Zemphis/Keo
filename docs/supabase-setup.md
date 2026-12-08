# Supabase and Google sign-in setup

Keo develops against a **hosted Supabase dev project** (Docker isn't needed). This guide sets up that project, Google
sign-in, the email magic link and the row-level security tests. You do every step that involves a secret yourself; the
only values that go in the repo's frontend are the project URL and the public anon key.

Do the sections in order. Dashboard menus move around between Supabase and Google releases, so if a label differs,
look for the nearest match.

## 1. Create the dev project

1. Sign in at [supabase.com/dashboard](https://supabase.com/dashboard) and create a project, for example `keo-dev`.
   Pick the region closest to you and save the database password in your password manager.
2. When it's ready, open **Project Settings → API** (or **Data API**) and copy:
   - the **Project URL** (`https://<project-ref>.supabase.co`)
   - the **anon / publishable** key
3. In the repo, copy `.env.example` to `.env.local` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Restart `npm run dev`. The Supabase section at `/dev` should say "Connected to the auth server".

## 2. Apply the database migrations

The schema lives in `supabase/migrations/`. Push it with the Supabase CLI (installed as a dev dependency):

```sh
npx supabase login                               # opens the browser once
npx supabase link --project-ref <project-ref>    # asks for the database password
npx supabase db push --remote --dry-run          # lists the migrations it would apply
npx supabase db push --remote                    # applies every migration not yet on the project
```

`--remote` is required: without it the CLI pushes to a **local** Supabase stack, which may belong to a different
project (for example one running in Docker under WSL on the default port `54322`; Keo's own local stack uses `55322`). If a push without `--remote` complains about
"remote migration versions not found", that's the cause; don't run the `migration repair` it suggests, which would
rewrite that other database's history. On Windows PowerShell, use `npx.cmd` if `npx` is blocked by the script policy.

Run `npx supabase db push --remote` again whenever a new migration file lands.

Phase 7's migrations (`*_daily_goal_met.sql`, `*_sync.sql`, `*_delete_account.sql`) add the streak flag, the sync
columns, triggers and RPCs (`apply_daily_deltas`, `delete_my_account`). Push them **before** opening the Phase 7 app
signed in: until they're on the project, every sync attempt fails (the app keeps the changes in its outbox and retries,
and the status bar shows "Sync failed").

## 3. URL configuration

**Authentication → URL Configuration**:

- **Site URL**: `http://localhost:5173`
- **Redirect URLs**: add each of these
  - `http://localhost:5173/**`
  - `http://127.0.0.1:5173/**`
  - `http://localhost:4173/**` (the production preview used by the e2e tests)

The app sends people back to `/auth/callback`; Supabase refuses any redirect that isn't on this list. Phase 11 adds
the production domain.

## 4. Email magic link (with a code)

The email provider is on by default. Two changes make it work well:

1. **Authentication → Emails → Templates → Magic Link**: add the one-time code so people can sign in on a different
   device or browser from the one they asked on (the link itself only works in the same browser, because of PKCE).
   For example:

   ```html
   <h2>Sign in to Keo</h2>
   <p><a href="{{ .ConfirmationURL }}">Sign in</a></p>
   <p>Or enter this code in Keo: <strong>{{ .Token }}</strong></p>
   <p>If you didn't ask for this, ignore this email.</p>
   ```

   Put the same code line in the **Confirm signup** template, which is what a brand-new email address receives.

2. **Sending limits**: without a custom SMTP server, Supabase only sends auth emails to members of your Supabase
   organization, and only a few per hour. That's fine for development with your own address. Before letting anyone
   else in, set up custom SMTP under **Project Settings → Authentication → SMTP** (Resend, Postmark, SES, …). That's
   tracked in Phase 11.

## 5. Google sign-in

### 5a. Google Cloud OAuth client

1. Go to [console.cloud.google.com](https://console.cloud.google.com/) and create a project (e.g. `Keo`).
2. Open **Google Auth Platform** (formerly "OAuth consent screen"):
   - **Branding**: app name `Keo`, your support email, developer contact email.
   - **Audience**: user type **External**. Leave the publishing status as **Testing** for now, and add your own
     Google account under **Test users** (only test users can sign in until the app is published, §8c).
   - **Data access**: the default `openid`, `.../auth/userinfo.email` and `.../auth/userinfo.profile` scopes are all
     Keo needs. Don't add sensitive scopes.
3. **Clients → Create client**:
   - Application type: **Web application**, name `Keo dev`.
   - **Authorized JavaScript origins**: `http://localhost:5173`
   - **Authorized redirect URIs**: `https://<project-ref>.supabase.co/auth/v1/callback`
     (Supabase shows this exact URL on its Google provider page, step 5b.)
4. Create it and copy the **Client ID** and **Client secret**. Keep the secret in your password manager; it never goes
   in the repo.

### 5b. Turn on the provider in Supabase

**Authentication → Sign In / Providers → Google**: enable it, paste the Client ID and Client secret, and save.

Now **Continue with Google** on `/signin` should take you to Google's consent screen and back to Keo, signed in.

## 6. Row-level security tests

There are two suites with the same checks:

- `supabase/tests/rls.pglite.test.ts` runs every migration in an in-process Postgres (PGlite) with a stub of
  Supabase's `auth` schema. It's part of `npm test` and CI, and needs no project. `sync.pglite.test.ts` does the
  same for the sync engine's server side (synced_at stamps, newest-wins updates, daily increments, account deletion).
- `supabase/tests/rls.hosted.test.ts` runs against your hosted project through the real API, which also covers
  Supabase's own grants and PostgREST. Set it up as follows.

`npm run test:rls` signs in as two throwaway users and proves neither can read or change the other's rows. It needs
the **service_role** key to create and delete those users.

1. **Project Settings → API**: copy the **service_role / secret** key.
2. Create `.env.test.local` in the repo root (git-ignored) containing:

   ```sh
   SUPABASE_SERVICE_ROLE_KEY=...
   ```

   It's read only by the RLS test runner under Node. Never put it in `.env.local` or anything with a `VITE_` prefix:
   this key bypasses row-level security.

3. Run `npm run test:rls`. Without the key (or without `.env.local`), the suite is skipped, which is what happens in CI
   for now.

The test users have random `@example.test` addresses and are deleted at the end of the run, which also deletes their
rows.

## 7. Core-loop e2e (local stack)

`e2e/core-loop.spec.ts` runs the whole loop signed in for real: sign in with an emailed code, a lesson and its
drills, a Python solve, a review, sync, then a second browser signs in to the same account and checks that everything
arrived. It runs against a **local** Supabase stack, never the hosted project, and is skipped unless you point it at
one.

1. Install Docker (Docker Desktop, or Docker in WSL). The Supabase CLI must run where `docker` is on the PATH: with
   Docker only in WSL, run the commands below from a WSL shell in the repo folder. WSL's own Node may be too old for
   `npx supabase`; the CLI's Linux binary (`supabase_linux_amd64.tar.gz` from the Supabase CLI's GitHub releases,
   the version in `package.json`) works on its own.
2. Start Keo's stack from the repo root: `npx supabase start`. It applies `supabase/migrations/` and uses ports
   55321–55329 (`supabase/config.jsonc`), so it can run next to another project's stack on the default 543xx ports.
   If it fails to pull a PostgREST image ("manifest unknown"), the version comes from the hosted project
   (`supabase/.temp/rest-version`, written by `supabase link`) and has no local image yet: move that file aside for
   the start (the CLI then uses its own default) and put it back afterwards.
   Its emails (with the sign-in code, `supabase/templates/`) go to the local mail server at
   `http://127.0.0.1:55324`.
3. `npx supabase status` prints the API URL and the anon (publishable) key. Run the test with them:

   ```powershell
   $env:KEO_E2E_SUPABASE_URL = 'http://127.0.0.1:55321'
   $env:KEO_E2E_SUPABASE_ANON_KEY = '<anon key from supabase status>'
   npx playwright test e2e/core-loop.spec.ts
   ```

   With those set, the e2e build talks to the local stack instead of `.env.local`'s project. The test refuses any
   URL that isn't on this machine, or a stack without Keo's tables, so it can't sign up users in another project's
   database. Each run signs up a new `keo-e2e-<time>@example.test` address.

4. `npx supabase stop` when done.

## 8. Production and the desktop app

The installed app talks to a separate **production** project (`keo-prod`), set up like the dev one (§1–§5) with
these differences. Its URL and anon key go into the release build from GitHub secrets (see
`.github/workflows/release.yml`); they are public by design.

### 8a. Desktop sign-in

The desktop app can't receive a web redirect, so Google and the email link come back through a `keo://` link: Supabase
redirects the system browser to `https://zemphis.github.io/Keo/auth/callback/` (from `site/auth/callback/`), which
opens `keo://auth/callback?code=…` and tells you the tab can be closed. Windows opens Keo (the installer registers
the scheme), and the app swaps the code for a session (PKCE, as on the web). The emailed code works as before, without
leaving the app.

1. **Authentication → URL Configuration**: add `https://zemphis.github.io/Keo/auth/callback/` to **Redirect URLs**
   (in the dev project too, to sign in from `npm run desktop`). Keep `keo://auth/callback` for builds from before
   this page existed (0.1.0). Set **Site URL** to `https://zemphis.github.io/Keo/`.
2. Nothing changes in Google Cloud: Google still redirects to Supabase's own callback URL, and Supabase then sends the
   browser on to `keo://`. Create a separate **Web application** client for production with the production project's
   callback URL (`https://<prod-ref>.supabase.co/auth/v1/callback`) and enter it on the production project's Google
   provider page.

### 8b. Web app sign-in

The web app on GitHub Pages (`https://zemphis.github.io/Keo/app/`, docs/web.md) signs in like any web build and comes
back to `/Keo/app/auth/callback`. **Authentication → URL Configuration**: add
`https://zemphis.github.io/Keo/app/auth/callback` to **Redirect URLs** on the production project. The email bot check
already works there: the Turnstile site key lists `zemphis.github.io` for the captcha page.

### 8c. Publish the Google consent screen

Until it's published, only test users can sign in. In **Google Auth Platform**:

1. **Branding**: app name `Keo`, logo (`src-tauri/icons/128x128.png`), home page `https://zemphis.github.io/Keo/`,
   privacy policy `https://zemphis.github.io/Keo/privacy/`, terms `https://zemphis.github.io/Keo/terms/`, and add
   `zemphis.github.io` under **Authorized domains**. The pages come from `site/` (the Pages workflow deploys them).
2. **Audience → Publish app**. Keo only asks for the basic `openid`, email and profile scopes, so Google doesn't
   require a verification review; the consent screen shows "Keo" once branding is approved.

### 8d. Hardening (before launch)

The anon key is public by design, so the project's own limits are what stop abuse.

1. **Email sending.** The built-in sender only mails your organization's members, a few per hour. Set up custom SMTP
   (**Authentication → Emails → SMTP Settings**; Resend, Postmark or Amazon SES all have free tiers) so anyone can
   get a code, using the same Magic Link template as §4.
2. **Rate limits** (**Authentication → Rate Limits**), per IP address unless noted:

   | Limit                                 | Value                                 |
   | ------------------------------------- | ------------------------------------- |
   | Emails sent (whole project, per hour) | 60 (raise it if real sign-ups hit it) |
   | Sign-ups and sign-ins (per 5 minutes) | 20                                    |
   | Token verifications (per 5 minutes)   | 20 (an emailed code is 6–10 digits)   |
   | Token refreshes (per 5 minutes)       | 150 (default)                         |

3. **CAPTCHA (Cloudflare Turnstile).** In the Cloudflare dashboard, **Turnstile → Add widget**: hostname
   `zemphis.github.io`, mode **Managed**. Put the **secret key** in Supabase (**Authentication → Attack Protection →
   Enable Captcha protection**, provider Turnstile) and the **site key** in the `VITE_TURNSTILE_SITE_KEY` repository
   secret, then release a build: from then on, requesting an email code needs a token. Google sign-in isn't affected.
   The widget runs on `https://zemphis.github.io/Keo/captcha/` (from `site/captcha/`) in a frame, because the desktop
   app's own page can't be a Turnstile hostname. Turn CAPTCHA on only once a release with the site key is out:
   older builds can't send a token, so their email sign-in would fail (Google still works).
4. **Database.** Migrations reach production through `.github/workflows/migrate.yml`: on a push to `main` that
   changes `supabase/migrations/`, it runs the database tests (including `supabase/tests/audit.pglite.test.ts`: RLS
   on every table, nothing granted to anon, pinned `search_path`) and then `supabase db push`. Create a
   `production` environment with yourself as required reviewer, and add `SUPABASE_ACCESS_TOKEN`,
   `SUPABASE_PROJECT_REF` and `SUPABASE_DB_PASSWORD` to it. Never add the service_role key to GitHub.
5. **Backups.** The free plan has no automatic backups. Users can export their own progress (Settings → Your data),
   and every review is in the append-only `review_log`, but upgrade to Pro (daily backups, 7 days kept) once real
   users depend on sync. Free projects also pause after a week without requests, which steady use prevents.
6. **Usage.** Check **Reports** weekly at first: database size (free limit 500 MB), auth users, emails sent and
   egress. `supabase/queries/usage.sql` has read-only queries for the database size, the largest tables and the
   accounts storing the most rows.

## Troubleshooting

| Symptom                                                      | Likely cause                                                                                       |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| Back on Keo with "redirect_to is not allowed" or on Home     | The redirect URL isn't in **Authentication → URL Configuration**.                                  |
| Google says `redirect_uri_mismatch`                          | The Google client's redirect URI must be the Supabase callback URL, not a localhost URL.           |
| Google says "access blocked: app not verified" / not tester  | Add your account under **Audience → Test users**.                                                  |
| Desktop: browser says it can't open the `keo://` link        | Keo isn't installed (or the install was moved): reinstall it and try again.                        |
| Desktop: Supabase lands on the Site URL instead of Keo       | `https://zemphis.github.io/Keo/auth/callback/` is missing from **Redirect URLs** (§8a).            |
| Magic link opens Keo but says the link expired or is invalid | Opened in a different browser than the one that asked for it. Use the code from the email instead. |
| No email arrives                                             | Built-in email only sends to your Supabase org's members, a few per hour. Check spam or wait.      |
| `npm run test:rls` says "skipped"                            | `.env.local` or `.env.test.local` is missing a value.                                              |
