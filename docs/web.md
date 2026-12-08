# The web app (phones and browsers)

Keo also runs as an installable web app at **https://zemphis.github.io/Keo/app/**: the same build the desktop app
wraps, served by GitHub Pages. It's how Keo works on iPhone and Android. Opened once, it can be added to the home
screen and then works offline like the desktop app; on a computer it runs in any modern browser.

## How it's published

`.github/workflows/pages.yml` publishes the whole Pages site in one go, because each Pages deploy replaces the
previous one:

- `site/` (home page, privacy, terms, the sign-in check and the desktop sign-in return page) at `/Keo/`.
- The app at `/Keo/app/`, built with `npm run build:web` (`vite build --base=/Keo/app/`) from the **newest `v*`
  tag**, so it matches the desktop release. A push to `site/` reuses that build (cached per commit) and never ships
  unreleased app code.

It runs when the Release workflow finishes (so a release reaches the web app a little after its installers are
built), on pushes that change `site/`, and by hand (Actions → Pages → Run workflow). By hand,
**app_ref** picks what to build the app from instead, e.g. `main` to try a change before releasing it; run it again
with app_ref empty to go back to the release. Releases from before the web build existed (0.1.1 and older) are
skipped, so the app first appears with the next release.

The build gets the same `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `VITE_TURNSTILE_SITE_KEY` secrets as the
desktop release. Sign-in needs `https://zemphis.github.io/Keo/app/auth/callback` in Supabase's redirect URLs
(docs/supabase-setup.md §8b).

### Addresses inside the app

Pages has no rewrites, so an address like `/Keo/app/lesson/two-sum` (a shared link, a refresh, the sign-in return)
has no file. `scripts/web/pages-404.mjs` makes the site's `404.html` a copy of the app's `index.html`, so the app
starts and its router opens the page; missing pages outside `/Keo/app/` go to the home page. The browser sees a 404
status for that first load, which is harmless. Once the service worker is installed it answers these addresses
itself.

## Installing and storage

`public/manifest.webmanifest` and the icons (`npm run build:brand`) make it installable. Settings → Offline → Install
Keo offers the browser's install prompt where there is one (Chrome, Edge and Samsung Internet, on Android and
computers), explains Share → Add to Home Screen on iPhone and iPad, and points computers to the desktop app
(`src/app/install.ts`, `InstallSettings.tsx`). Installed copies ask for persistent storage.

Storage is the main difference from the desktop app. A guest's progress lives in the browser's IndexedDB, and Safari
deletes the data of a site that **isn't** on the home screen after 7 days without a visit, so on iPhone install it or
sign in. The C++ toolchain (~124 MB stored) and Pyodide download the first time they're used, as in the old web
build, not with the app.

## Trying it locally

```sh
npm run build:web
```

Then serve a folder laid out like Pages: `site/` at the top, `dist/` copied to `app/`, and
`node scripts/web/pages-404.mjs <folder>`, served at `/Keo/` with `404.html` for missing files. Build with
`npm run build:web` rather than calling Vite directly from Git Bash: Git Bash rewrites `--base=/Keo/app/` into a
Windows path.

## Things to check on real phones

C++ compiles in the browser, which takes a lot of memory: iPhone Safari may reload a tab that uses too much,
especially on older phones. Python and the lessons are lighter. Typing code on a phone keyboard works but is slow;
lessons, drills and review are the comfortable part on a small screen.
