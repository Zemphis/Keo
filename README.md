<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/logo-dark.png" />
    <img src="public/brand/logo-light.png" alt="Keo logo: a cat's nose and whiskers" width="240" />
  </picture>
</p>

# Keo

Learn coding concepts for technical interviews step by step: short lessons and drills, spaced-repetition review, and
coding problems you solve in C++ or Python. Keo is becoming a desktop app (Windows first) where everything, including
running your code, works offline on your own computer.

See [ROADMAP.md](ROADMAP.md) for the plan. Phases 1 and 2 are done: the app shell and Obsidian-style design system,
plus accounts (Google sign-in and email magic link via Supabase), the progress tables with row-level security, and guest
mode (progress kept in IndexedDB and moved to the account at sign-in). Phase 3 adds the content pipeline: lessons are
files in `content/`, drafted with Claude, reviewed at `/dev/review`, and built into static JSON — see
[docs/content.md](docs/content.md). Phase 4 adds the lesson player: read the note, then work through drills (missed
ones come back at the end), earn XP, and the lesson's cards join the review queue; each unit has an optional test-out
quiz. Phase 5 adds spaced-repetition review: an Anki-style queue (FSRS) with basic, cloze, code-recall and
complexity cards, daily limits in Settings, a card browser at `/cards` and review stats at `/stats`. Phase 6 adds the
C++ problem workspace at `/lesson/<id>/code`: write the function in the browser, run the examples or submit against
hidden tests (compiled to WebAssembly in a worker; the ~39 MB toolchain downloads on the first coding step and is
cached by a service worker), with hint tiers, an editorial after solving or giving up, and solved problems coming
back in the review queue to re-solve from scratch. Phase 7 adds the daily goal and streak (with earned streak
freezes), the Today dashboard with per-track mastery, sync between devices (an IndexedDB outbox pushed to Supabase
and changes pulled on sign-in, focus and reconnect), undo of the last review rating, and an Account page with progress
export/import and account deletion. The Phase 0 checks and a local-data panel are at `/dev`, and the
component gallery is at `/dev/ui`.

## Getting started

Requires Node 22.18+ (it runs the TypeScript scripts directly).

```sh
npm install
npm run dev        # builds the precompiled C++ header on first run (~30 s), then starts Vite on :5173
```

The app runs without a backend (everyone is a guest). To turn on accounts, follow
[docs/supabase-setup.md](docs/supabase-setup.md): create a Supabase project, copy `.env.example` to `.env.local`, push
the migrations and set up Google sign-in.

## Scripts

| Script                   | What it does                                                                     |
| ------------------------ | -------------------------------------------------------------------------------- |
| `npm run dev`            | Dev server                                                                       |
| `npm run build`          | Production build into `dist/`                                                    |
| `npm test`               | Unit tests (Vitest), including RLS checks in an in-process Postgres              |
| `npm run test:rls`       | RLS checks against the hosted Supabase project (needs a key)                     |
| `npm run test:e2e`       | Browser tests (Playwright) against the production build                          |
| `npm run lint`           | Lint (oxlint)                                                                    |
| `npm run typecheck`      | TypeScript                                                                       |
| `npm run format`         | Format with Prettier                                                             |
| `npm run build:pch`      | Rebuild the precompiled STL header (automatic in `dev` and `build`)              |
| `npm run build:content`  | Validate `content/` and build `public/content/` (automatic in `dev` and `build`) |
| `npm run check:content`  | Also compile and run every reference solution and code drill                     |
| `npm run generate`       | Draft lessons with Claude (see docs/content.md)                                  |
| `npm run spike:cpp-node` | Time the C++ compiler under Node                                                 |

## How C++ runs in the browser

- `src/runner/cpp/compiler.worker.ts`: a long-lived worker that loads clang compiled to WebAssembly
  ([@yowasp/clang](https://www.npmjs.com/package/@yowasp/clang)) and compiles `main.cpp` to a WASI program. Common STL
  headers are precompiled (`public/toolchain/stl.h.pch`, generated) and included automatically.
- `src/runner/cpp/exec.worker.ts`: a throwaway worker per run that executes the program with
  [@bjorn3/browser_wasi_shim](https://www.npmjs.com/package/@bjorn3/browser_wasi_shim). It is terminated when it
  exceeds the time limit, so the compiler stays warm.
- `src/runner/cpp/cppRunner.ts`: the main-thread API (`run({ source, stdin, timeoutMs })`).

Programs are compiled with `-std=c++20 -O1 -fno-exceptions` (the WebAssembly C++ library has no exception support), so
a `throw` aborts the program and is reported as a runtime error.

## Project layout

```
src/app/        router, app layout (sidebar | view | right panel, status bar)
src/components/ design-system components (Button, Tabs, Modal, Toast, Callout, Markdown, Sidebar, …)
src/styles/     design tokens and global styles
src/theme/      dark/light theme provider
src/routes/     pages; routes/dev/ has the Phase 0 checks and the UI gallery
src/content/    content schema (zod), content loading, review API types
src/data/       curriculum types for the shell
src/hooks/      shared hooks (the status bar's streak, goal, due cards and sync state)
src/lesson/     lesson player: drill grading, the drill queue, drill components, unit test-out
src/runner/     code runners (C++ now, Python later), the generated test harness, grading and compiler diagnostics
src/problem/    the problem workspace: editor, test console, hints and solution, XP and re-solve scheduling
src/srs/        spaced repetition: FSRS scheduler (ts-fsrs), the daily queue, recording reviews, stats
src/review/     review screen, card faces per type, card history
src/auth/       session state, sign-in helpers, route guard, guest lesson access
src/db/         IndexedDB (Dexie) progress store, merge rules and the guest → account upload
src/progress/   lesson progress, completion (cards + XP), daily goal, streaks and mastery, live progress hooks
src/sync/       sync engine (outbox, push/pull, Supabase remote, provider) and progress backups
src/account/    Account page sections (export/import, account deletion)
src/lib/        shared clients (Supabase)
src/spikes/     Phase 0 check components (shown at /dev)
scripts/        build-time scripts; scripts/content/ builds, checks and serves content
tools/generate/ the lesson generator and its prompts
content/        syllabus.yaml and approved lessons (CC BY-SA 4.0)
supabase/       Supabase config, SQL migrations and RLS tests
docs/           setup guides
e2e/            Playwright tests
```

## Support

Keo is free. If it helps you, you can support development on [Ko-fi](https://ko-fi.com/Zemphis). The link
lives in one place, `src/lib/sponsor.ts`.

## License

Code: [GNU GPL v3.0 or later](LICENSE). Lesson content in `content/` is CC BY-SA 4.0.
