# Keo — Development Roadmap

## Context

Keo is a desktop app for software-engineering interview prep and skill growth. It combines three things:

- **Anki**: spaced repetition.
- **Duolingo**: short step-by-step lessons, streaks and daily goals.
- **LeetCode**: coding problems checked against tests.

The look follows Obsidian's layout (dark-first, sidebar, tabs, minimal) with **orange + teal** accents in place of purple. The repo (`C:\Users\drmah\OneDrive\Desktop\Keo`) is empty, so this roadmap starts from scratch. The steps are numbered in order and have no dates.

## Locked decisions

| Area           | Decision                                                                                                                    |
| -------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Platform       | Desktop app (Tauri, Windows first) wrapping the React app; Supabase for accounts and sync                                   |
| Stack          | React + TypeScript + Vite                                                                                                   |
| Code execution | Inside the app (WebAssembly in a Web Worker), no server                                                                     |
| Languages      | **C++ first**, then Python                                                                                                  |
| Accounts       | Supabase Auth: Google sign-in (plus email magic link as a fallback)                                                         |
| Storage        | Supabase Postgres holds progress; IndexedDB is a local cache for offline use and fast reviews; JSON export kept as a backup |
| Content        | AI-generated offline, reviewed by a human, shipped as static files. User-created content comes after launch.                |
| Live AI        | None at launch (hints are pre-written in tiers)                                                                             |
| Curriculum     | DSA fundamentals, interview patterns, system design / CS theory                                                             |
| Lesson flow    | Learn → Drill → Code; each lesson feeds cards into the review queue                                                         |
| Motivation     | Streaks + daily goals                                                                                                       |
| Look           | Obsidian-like visual theme, orange/teal accents, subtle cat touches                                                         |
| Business       | Free / open source, solo dev aiming at a public launch                                                                      |

## Architecture

```
content/ (Markdown + YAML, in git)  ──build──▶  public/content/*.json (static)
                                                     │
React SPA ── lesson player / review queue / problem workspace
   │                 │                         │
 Dexie (IndexedDB)  ts-fsrs scheduler   Web Worker runners
 local cache +                           ├─ C++: WASM clang → .wasm → WASI shim
 outbox of changes                       └─ Python: Pyodide (later)
   │  sync (push outbox / pull changes since last sync)
   ▼
 Supabase: Auth (Google) + Postgres (row-level security per user)
```

Lesson content stays as static files, not in the database. Only user data lives in Supabase, so the free tier goes a long way.

**Key libraries**

- Routing: `react-router`
- Backend: `@supabase/supabase-js`, plus the Supabase CLI for migrations and local dev (`supabase start`)
- Local cache: `dexie`
- Server state: `@tanstack/react-query`
- Scheduling: `ts-fsrs` (FSRS algorithm, a better successor to Anki's SM-2)
- Code editor: `@uiw/react-codemirror` with `@codemirror/lang-cpp` and later `lang-python`
- Markdown: `react-markdown` + `remark-gfm` + `rehype-katex` + `shiki`
- C++ compiler: `@yowasp/clang` (fallback: binji's wasm-clang)
- Running compiled C++: `@bjorn3/browser_wasi_shim`
- Python: `pyodide`
- Desktop shell: Tauri 2 (Edge WebView2 on Windows), with its deep-link and updater plugins
- Tests: `vitest` + `playwright`

## Data model (summary)

**Content (static):**

- `Track`, a top-level area (e.g. "DSA Fundamentals"), contains `Unit` → `Lesson`.
- A `Lesson` has:
  - `notes` (Markdown)
  - `drills[]`: MCQ, fill-in-the-blank, order-the-lines, predict-output, complexity-pick
  - `problem?`: statement, a starter snippet per language, visible and hidden tests, 3 hint tiers, reference solution and editorial
  - `cards[]`: front/back, cloze, and code-recall cards
- Every item has a stable `id` and a `version` so user progress survives content updates.

**User state (Supabase Postgres tables, mirrored in IndexedDB):**

- `profiles`: display name, avatar, timezone, daily goal, settings (linked to `auth.users`)
- `card_states`: FSRS fields per (user, card id)
- `lesson_progress`
- `submissions`: latest code per problem and language
- `review_log`: append-only
- `daily_stats`: XP, reviews and minutes per day; streaks are computed from this

Every table has `user_id`, `updated_at`, and **row-level security** so a user can only read and write their own rows. If two devices change the same row, the newer `updated_at` wins. `review_log` only appends, so it never conflicts.

**Export file (backup):** `keo-progress-YYYY-MM-DD.json` with `{schemaVersion, exportedAt, appVersion, data}`. Imports are checked with `zod` and uploaded to the account.

---

## Roadmap

### Phase 0 — Foundations & risk spikes ✅ (done 2026-12-03, except the hosted Supabase project)

**Findings:**

- C++ compiles and runs in the browser with `@yowasp/clang` + a precompiled STL header: ~2–2.8 s per compile once warm, ~0.5–1 s for small programs. Timeouts, compile errors, runtime errors and output limits all verified in Playwright.
- Without the precompiled header a compile takes ~4.5 s, so the header is required.
- `-fno-exceptions` is required: the WASM C++ library has no exception support, so `throw` / `.at()` out of range abort the program (reported as a runtime error). Lessons must not rely on exceptions.
- Download: ~39 MB compressed (compiler 22.6 MB + libraries 4.3 MB + header 11.8 MB), cached after the first visit. Largest single file is 74 MB uncompressed, so too big for some web hosts. Moot for the desktop app, which ships these files in its installer (step 43).
- ts-fsrs lets Easy go up to 2 days past the maximum interval; the wrapper (`src/srs/scheduler.ts`) clamps it.
- Docker isn't installed, so the local Supabase stack (`supabase start`) can't run yet; use a hosted dev project or install Docker Desktop.

1. Scaffold Vite + React + TS. Set up oxlint, Prettier, Vitest, Playwright and GitHub Actions CI. Pick a license (GPL v3 for code, CC BY-SA for content).
2. **C++ WASM spike (biggest risk).** In a Web Worker:
   - Compile a `#include <vector>/<unordered_map>/<algorithm>` program with `@yowasp/clang`.
   - Run it through the WASI shim with stdin/stdout.
   - Measure the download size, cold-start time and warm compile time.
   - Prove a compile/run timeout works by killing the worker.
   - Done when a cached warm compile+run takes under ~3 s.
   - Fallback: wasm-clang, or as a last resort a C++ interpreter (JSCPP) for simple drills.
3. FSRS spike: wire `ts-fsrs` to a dummy deck and check that the intervals look right for each rating (Again, Hard, Good, Easy).
4. Supabase setup:
   - Create dev and prod projects and install the Supabase CLI.
   - Run a local stack with `supabase start`.
   - Keep the database schema as SQL migrations in `supabase/migrations/`.
   - Keep keys in `.env.local`. Only the public anon key goes in the frontend.

### Phase 1 — App shell & Obsidian-style design system ✅ (done 2026-12-03)

**Findings:**

- Styling is CSS Modules plus CSS-variable tokens (`src/styles/tokens.css`). Radix UI primitives (Dialog, Toast, Tooltip, Tabs, Collapsible) supply accessibility, and we style them ourselves.
- The theme is dark by default with a manual toggle; the OS setting is ignored. The choice is saved in `localStorage` and applied before first paint.
- The main pane shows **one view per route** (`/`, `/lesson/:id`, `/review`, `/settings`). Obsidian-style multi-tab is moved to the backlog.
- The sidebar tree and status bar run on a typed mock fixture (`src/data/curriculum.mock.ts`) and a mock `useStatus()` hook. Phases 3, 5 and 7 replace their internals.
- The Markdown stack (react-markdown, GFM, KaTeX, callouts) loads lazily with the first note (~131 KB gzipped). Shiki uses the JavaScript regex engine and loads each language on demand (C++ grammar ~65 KB gzipped). The app's entry chunk is ~131 KB gzipped.
- The Phase 0 checks moved to `/dev`. The component gallery is at `/dev/ui`. Both are lazy-loaded and kept in production builds for the e2e tests; their sidebar links show only in dev.

5. Design tokens as CSS variables:
   - Dark and light themes; near-black backgrounds (`#1e1e1e` / `#262626`), muted borders.
   - **Orange** as the main accent (actions, streak flame); **teal** as the second (success, "due", mastery).
   - Inter for UI text, JetBrains Mono for code, both self-hosted via `@fontsource`.
6. Layout:
   - Collapsible left sidebar with a file-tree-style curriculum (Track › Unit › Lesson) and due counts.
   - One view per route in the main pane, and an optional right panel (hints, notes, outline) that a route fills with `<RightPanel>`.
   - Status bar showing the streak, cards due today, daily goal progress and sync status.
   - On mobile (<768px) the sidebar and right panel become overlay drawers. `Ctrl+\` toggles the sidebar.
7. Core components: buttons, tabs, a Markdown note renderer styled like Obsidian's reading view, a callout box (`> [!tip]`), a progress ring, toasts and modals.

### Phase 2 — Accounts & auth ✅ (code done 2026-12-04; hosted project and Google client set up by hand, see `docs/supabase-setup.md`)

**Findings:**

- Development uses a hosted Supabase dev project (no Docker). The RLS rules are tested twice: in an in-process Postgres
  (PGlite with a stub of Supabase's `auth` schema, part of `npm test` and CI) and against the hosted project
  (`npm run test:rls`, using a service-role key from the git-ignored `.env.test.local`).
- Auth uses the PKCE flow. A magic link only works in the browser that requested it, so the email also carries a one-time
  code (the Magic Link and Confirm signup templates need `{{ .Token }}`).
- Supabase's built-in email only reaches members of your Supabase org, a few per hour; custom SMTP is needed before
  launch (step 46).
- Signed-out visitors land in the app as guests. Guests can open the first unit of every track; `/account` and later
  units ask them to sign in.
- `profiles.timezone` starts empty (the sign-up trigger can't see the browser) and the app fills it in on first sign-in.
- Every local row has an `owner` (`guest` or the user id). Guest rows are uploaded at sign-in chunk by chunk and re-owned
  locally as each chunk lands, so retries never double-count daily stats. Newer `updated_at` wins; daily counters add
  up; the review log skips ids it already has.
- `daily_stats` counters can't simply use newest-wins between two devices on the same day; the Phase 7 sync engine needs
  to merge them (e.g. per-device rows, or sync deltas).

8. Google sign-in:
   - Create a Google Cloud OAuth client and add the Supabase callback URL.
   - Enable the Google provider in Supabase.
   - Add email magic link as a fallback.
9. Sign-in page, session handling, a protected app layout and sign-out. A database trigger creates the user's `profiles` row on first sign-in.
10. Create the progress tables with row-level security policies, plus a test that proves one user cannot read another's rows.
11. Guest mode: people can try the first lessons without an account, with progress kept only in IndexedDB. When they sign up, that progress is uploaded to the new account.

### Phase 3 — Content schema & AI generation pipeline (code done 2026-12-04; seed lessons not yet generated)

**Findings:**

- A lesson is a folder (`content/<track>/<unit>/<lesson>/`: `notes.md`, `drills.yaml`, `cards.yaml`, `problem/`).
  `content/syllabus.yaml` is the hand-written outline: order, titles, kind (concept / coding / theory) and the brief
  the generator writes from. Lessons show in the app only once approved; empty units and tracks are hidden.
- Guest access is "first unit of each track" in the _built_ curriculum, so until a track's first syllabus unit has
  approved lessons, its first non-empty unit is the free one.
- Problems are typed function signatures (`int`, `long long`, `double`, `bool`, `char`, `string`, nested `vector`);
  tests are YAML args + expected value. The C++ harness that wraps the user's function is generated from the
  signature (`src/runner/harness/cppHarness.ts`) and is what Phase 6 runs in the browser.
- `npm run check:content` compiles and runs every reference solution, starter and predict-output drill under Node
  with the same toolchain, flags and precompiled header as the browser (~6 s cold start, then ~1 s per problem;
  passes cached by hash). CI runs it.
- `content/ids.lock.json` records every shipped lesson, problem and card id; the build fails if one disappears
  unless it is moved to `retired`.
- The generator returns `<file path>` blocks instead of structured JSON (test values are arbitrary JSON, which a
  strict output schema handles poorly); validation and the code checks decide, and failures go back to the model
  for up to two repair rounds. Uses Opus 5.5 with adaptive thinking and the server-side refusal fallback.
- Review mode is a dev-only route backed by a Vite middleware. Windows/OneDrive refuse to rename a watched folder
  (`EPERM`), so moves fall back to copy + delete.
- Playwright builds a fixture curriculum (`e2e/fixtures/content/`) so browser tests don't depend on lesson wording.
- Hidden tests ship in the lesson JSON (code runs in the browser), so a determined user can read them.

12. Define the content schema in `zod`, and write the build script `scripts/build-content.ts`. It turns Markdown + YAML frontmatter into validated JSON and fails the build on bad IDs, missing tests or broken links.
13. Generator `tools/generate/`. It is a Node script that calls the Claude API using a fixed prompt template for each lesson type, and writes draft files to `content/_drafts/`.
14. Review tooling, run before anything moves from `_drafts/` to `content/`:
    - A local "review mode" page to preview, edit and approve drafts.
    - An automatic check that compiles every reference solution and runs it against all tests.
    - Rule: **problems are original**, never copied from LeetCode.

### Phase 4 — Lesson player (Learn → Drill) ✅ (done 2026-12-04)

**Findings:**

- **Nothing is locked.** Every lesson can be opened; the curriculum order is a recommendation (Home's "Next lesson"
  and the finish screen suggest the first unfinished one). Guests are still limited to the first unit of each track.
  The placement quiz became an optional per-unit **test-out** at `/unit/:unitId/test-out`.
- A lesson page has a step bar: Learn → Drill (→ Code, shown as "soon" on coding lessons until Phase 6). Coding
  lessons complete after their drills; Phase 6 adds the Code step with its own XP.
- Drills come one at a time and are graded on Check, with the explanation. A missed drill goes to the back of the
  queue and returns until answered right once; no hearts. Enter checks and continues, 1–9 pick a choice,
  Ctrl+Enter checks predict-output. Order-lines can be dragged (mouse anywhere on a row, touch on the handle),
  moved with ↑/↓ buttons, or with Alt+↑/↓.
- Grading: fill-in blanks ignore case, surrounding spaces and repeated spaces; predict-output ignores trailing spaces
  on each line and trailing newlines; order-lines compares line text, so identical lines (two `}`) are
  interchangeable. Choices are never shuffled (answers are indices, and "all of the above" must stay last).
- XP: 10 for finishing a lesson, +5 if every drill was right first try; 5 per lesson passed in a test-out
  (80% right first try, up to 2 random drills per unfinished lesson; it stops as soon as passing is out of reach,
  and a retry draws new questions). Redoing a completed lesson is "practice": no XP, cards untouched.
- Completion writes, in one IndexedDB transaction: `lesson_progress` (completed), a `card_states` row per card in
  FSRS state New, due immediately (cards already scheduled keep their state), and today's `daily_stats` (xp,
  lessons_completed). The day uses the profile's time zone, else the browser's. `new_cards` is left for Phase 5 to
  count first reviews.
- The position inside a lesson is saved in `lesson_progress.step` (`learn`, or `drill:<n>:<queue>:<missed>` with
  base-36 drill indices; fits the 100-character column for up to 36 drills), so reopening resumes the drill queue.
  If the lesson's drill count changes, the drills restart.
- Signed-in users' progress is also only on the device for now; the Phase 7 sync engine uploads it. The status bar's
  daily goal shows real XP; the streak is still a mock.
- Fixed a Phase 1 layout bug: on phones with both drawers closed, the desktop grid columns won over the mobile one
  and the main view was 0 px wide.

15. Learn step: render the concept note.
16. Drill engine with one component per drill type. It grades instantly, explains the right answer, and lets the user retry missed drills at the end, Duolingo-style.
17. When a lesson is completed, its cards enter the review queue as _new_ cards and XP is awarded. All lessons stay open; an optional test-out quiz per unit marks its lessons done for learners who already know the material.

### Phase 5 — Spaced-repetition review ✅ (done 2026-12-04)

**Findings:**

- **Queue rules (Anki-style).** Review cards are due on the calendar day of their due date in the profile's time
  zone (so a morning session also takes cards due that afternoon), most overdue first, at most `reviewsPerDay` a
  day. New cards are introduced at most `newPerDay` a day, oldest lesson first. Learning/relearning cards are never
  capped: one due now is shown before anything else; when only later ones are left, one due within 20 minutes is
  shown early, otherwise the screen counts down and resumes on its own. Limits count against today's review log
  (distinct first reviews; reviews of Review-state cards).
- **Mixing.** Reviews are shuffled in a fixed order per day (hash of day + card id) and new cards are spread evenly
  between them. The spread uses today's done counts, so recomputing the plan after every card keeps the mix instead
  of pushing new cards to the end (a bug caught by the queue tests).
- The review screen picks the next card only when the session moves on (load, a rating, a wake-up), never on a
  re-render, so a card can't change under the learner. It works on a snapshot of the owner's rows that its own
  reviews update; the status bar and sidebar use live queries.
- **Limits** default to 20 new / 200 reviews, saved in `profiles.settings.review` for an account and in
  localStorage for a guest. Unknown or out-of-range values fall back field by field.
- **A review** writes the card state, an append-only `review_log` row (client-generated uuid) and today's
  `daily_stats` in one IndexedDB transaction: `reviews` +1, `new_cards` +1 on a card's first review, `seconds` capped
  at 60 per card, and **1 XP unless the rating is Again**. Dexie schema v2 adds a `[owner+review]` index on the log.
- **Card types.** Cloze deletions are handled by a remark plugin, so cloze text keeps full Markdown; a deletion
  can't contain or sit inside inline code (the schema rejects it). Code recall is typed in CodeMirror
  (`@uiw/react-codemirror` + `@codemirror/lang-cpp`, pulled forward from Phase 6 and lazy-loaded) and compared with
  the reference side by side. Complexity recall is typed and checked leniently (notation, `log` bases, sums and
  products in any order) as a hint only: the learner always rates themselves.
- Rating keys: Space/Enter shows the answer, 1–4 rate, Space/Enter after the answer is Good. Inside an answer field
  the keys type; Ctrl+Enter (code) or Enter (complexity) shows the answer, and focus then moves to the ratings.
- **History and stats.** Card history (schedule, chance of recall now, every review) opens from the review screen
  after the answer and from the card browser at `/cards`. `/stats` shows reviews per day by rating, true retention
  (share of Review-state reviews not rated Again; mature = interval ≥ 21 days), a 30-day due forecast and card
  counts per track. Charts are a small hand-rolled SVG bar chart with tooltips, a legend and a table view; rating
  colors are `--viz-*` tokens checked with a palette validator (the light-theme amber is under 3:1 contrast, which
  is why the legend and table are always there).
- Cards whose content disappeared (lesson unpublished, card removed) are skipped for the session and left out of
  the browser; their schedule is kept in case they come back.
- Not done: undo of the last rating (the review log is append-only on the server, so undo needs the Phase 7 outbox)
  and a per-user desired-retention setting (FSRS defaults to 90%).

18. Review screen in Anki style: show the card, reveal the answer, rate it Again/Hard/Good/Easy using FSRS. Rating keys 1–4, space to reveal.
19. Queue rules: a daily new-card limit and a review cap in settings. Due cards are mixed across tracks.
20. Card types: basic, cloze, **code-recall** (write a key snippet such as BFS from memory and compare it with the reference), and complexity-recall.
21. Write review logs and show per-card history, plus a simple stats page (reviews per day, retention).

### Phase 6 — C++ problem workspace (LeetCode-style) ✅ (done 2026-12-06)

**Findings:**

- The workspace is its own route, `/lesson/:lessonId/code`, lazy-loaded with CodeMirror and the runner and opened
  from the lesson's Code step: statement | editor over console, with draggable dividers remembered per browser. On
  phones the panes become Problem / Code / Result tabs. Coding lessons still complete after their drills; solving
  the problem is a separate reward.
- **Runner.** The exec worker streams output to the main thread, so the runner restarts a per-test clock each time
  the harness starts a test: every test gets `timeLimitMs` (the first gets 2 s more for starting the program), and a
  stopped program still shows which test it was on. Output the program buffered (`cout` without a flush) is lost
  when it is stopped. Run uses the visible tests, Submit all of them; each test shows its input, output, expected
  value and printed text, and failing hidden tests show their input too.
- **Diagnostics.** clang's output is parsed and tied to the learner's lines: errors inside STL templates follow the
  "requested here" notes back to the learner's line, harness errors get a "keep the starter's signature" hint, and
  an unclosed `{` (which swallows the generated `main()` and causes a cascade of errors) is reported as such.
  Errors are underlined in the editor (`@codemirror/lint`) and link to their line.
- **Hints and giving up.** Three tiers revealed one at a time, kept in `submissions.hints_used`. Giving up (offered
  after a Submit or all three hints, with a confirmation) sets `submissions.gave_up_at` and unlocks the editorial
  and reference solution, as solving does. New migration `20261206000100_submission_attempts.sql` adds both
  columns: push it (`npx supabase db push --remote`) before a guest with a saved solution signs in, or the guest
  upload is rejected for the unknown columns. Dexie v3 fills the fields in for existing local rows.
- **XP.** 15 for the first accepted Submit, 10 if a hint was shown, none after giving up; 5 for re-solving a due
  problem.
- **Problems as review items.** Step 25's "linked cards": the lesson's cards still join the queue when its drills
  are finished; the problem itself becomes the review item `<lesson-id>:problem` on its first solve or give-up (the
  card slug `problem` is reserved). It is scheduled by FSRS with the short-term learning steps off, so its shortest
  interval is a day: a first solve (Good) comes back in about 3 days, 2 with hints (Hard), a give-up (Again) the next
  day. When due, the review queue shows a Re-solve card. Re-solve mode (`?resolve=1`) resets the code to the
  starter and the hints to 0 and hides the solution; accepted is Good (Hard with hints), giving up is Again. Submits
  outside a due re-solve never change the schedule, so resubmitting saved code can't game it. Re-solving replaces
  the saved code. Problem items count against the daily review limit; the card browser doesn't list them.
- **Toolchain loading.** Nothing downloads until a coding step opens; progress (compiler plus precompiled header)
  shows in the toolbar and the console. A small hand-written service worker (`public/sw.js`, production builds only)
  caches the toolchain cache-first by versioned URL (Vite hashes the compiler files' names; the header files are
  fetched with `?v=<stamp>`) and deletes older versions. The desktop app ships these files in its installer instead (step 43). A first visit waits up
  to 3 s for the worker to take control, so the first download is cached too.
- Fixed: Vitest runs Vite in serve mode, which started the content dev plugin and rebuilt `public/content` under a
  running dev server.
- The e2e fixture curriculum has a second track (Practice) whose guest-open first unit has a coding lesson.
- Not done: custom test input (edit an example and run it), per-test run times, and a setting to clear the cached
  compiler.

22. Split view: problem statement and examples on the left, CodeMirror editor on the right, test console at the bottom.
23. Runner worker:
    - Wrap the user's function with a generated test harness `main()`.
    - Compile, run the visible tests ("Run"), then the hidden tests ("Submit").
    - Report pass/fail, the diff, stdout/stderr, compile errors mapped to line numbers, and time.
    - Enforce timeouts and output limits.
24. Show the hint tiers one at a time. After a solve or after giving up, show the editorial and reference solution.
25. Solving a problem schedules its linked cards. Failing an earlier-solved problem flags it for re-practice; the problem itself becomes a review item.
26. Lazy-load the toolchain: download it only on the first visit to a coding step, show a progress bar, and cache it with the Cache Storage API / service worker.

### Phase 7 — Motivation, sync & account ✅ (code done 2026-12-06; migrations to push by hand, see `docs/supabase-setup.md`)

**Findings:**

- **Daily goal** is XP only (`profiles.daily_goal`, 1–1000, presets 10/20/30/50) in Settings and on the Account page;
  a guest's goal is kept in localStorage. Each owner's goal is mirrored to localStorage so code recording XP inside an
  IndexedDB transaction can read it. Lowering the goal re-checks today at once.
- **Streaks count days the goal was met.** `daily_stats.goal_met` turns on once the day's XP reaches the goal in
  effect at the time and never turns off, so raising the goal can't break a past streak. Today never counts as a
  miss: until its goal is met the streak shows through yesterday (the status bar flame is dimmed).
- **Streak freezes are computed, not stored.** Walking the days: every 7th day of a streak earns one (at most 2
  banked), and a missed day during a streak spends one (the streak survives but doesn't grow). Nothing extra to sync,
  and every device with the same rows shows the same streak.
- **Today dashboard:** due reviews, next lesson (with track › unit), goal ring, streak (best, freezes, last 14 days:
  met / frozen / missed / no streak yet) and per-track bars for lessons done and cards mastered (FSRS Review state with
  an interval of 21+ days, problems excluded). Guests get the same dashboard.
- **Sync engine (`src/sync`).** Every progress write puts the row and an outbox entry (Dexie v5) in one transaction,
  for signed-in owners only. Row entries are deduplicated per row and re-added with a new seq on each change, so a
  push in flight can't drop a newer edit. Pushes go 1.5 s after a change; syncs (push, then pull) run on sign-in,
  focus (at most every 15 s, which also reloads the profile), reconnect and from the status bar, retrying with
  back-off (5 s → 5 min). A Web Lock per owner keeps tabs from syncing at once.
- **Pull cursor is server time.** A trigger stamps `synced_at = clock_timestamp()` on every write; devices pull rows
  after their cursor minus a minute (late-committing transactions), in pages of 1000. Merging is idempotent, so the
  overlap is harmless. Client `updated_at` still decides who wins, never what to pull.
- **Conflicts.** The server enforces newest-wins on card_states, lesson_progress and submissions (a BEFORE UPDATE
  trigger skips older rows), and a completed lesson never goes back to in progress while a completion always lands.
  The client merges with the same rule (`incomingWins`); a pulled row that wins drops the local outbox entry.
- **Daily counters merge as increments** (Phase 2's open question). The outbox records each `+XP/+reviews…` with a
  client uuid and `apply_daily_deltas()` applies each id once (ids pruned after 90 days). A pulled day becomes the
  server's counters plus this device's unsent increments. Days recorded before sync existed, and imported days, go up
  as `max` increments so activity already uploaded by the guest upload isn't counted twice.
- **Undo the last rating** (Z, Ctrl+Z or the button) while it is still in the outbox, under the sync lock: the card
  state is restored with a new `updated_at`, the log row and its increment are dropped. Once pushed, undo is refused
  (the server's review_log is append-only). Guests can always undo.
- The guest → account upload now runs inside the sync provider, before the first sync.
- **Account page:** profile, daily goal, export (`keo-progress-YYYY-MM-DD.json`, synced first so it is complete),
  import (zod-checked; merges: newer rows win, known reviews skipped, each day keeps the larger counters; importing
  twice changes nothing), sign-out (tries to sync first; warns if changes are still unsent, which stay in the outbox
  for the next sign-in on this device) and **delete account** (`delete_my_account()` deletes the auth user, which
  cascades; the device's rows for the account are removed too). Guests get export/import in Settings.
- Profile changes (name, goal, review limits) still go straight to Supabase and need a connection; only progress goes
  through the outbox.
- Not done: syncing signed-in users in e2e (needs a Supabase project in CI; the engine is tested against an in-memory
  server and the RPCs in PGlite and the hosted suite), multi-level undo.

27. Daily goal (e.g. 20 XP or N reviews) and a streak with a streak-freeze rule. Both are computed from `daily_stats` using the timezone saved in the user's profile, so they match across devices.
28. Home dashboard: a "Today" panel (due reviews, next lesson, goal progress), the streak, and a mastery overview per track.
29. Sync engine:
    - Every change is written to IndexedDB first and added to an outbox, so reviews feel instant and work offline.
    - The outbox is pushed to Supabase in batches.
    - Changes since the last sync are pulled on sign-in, when the app regains focus and on reconnect.
30. Account page: profile, daily goal setting, export progress as JSON, import a backup, and delete account (removes all the user's rows).

### Phase 8 — Curriculum production (in progress: syllabus done 2026-12-06, every lesson drafted, review under way)

**Decisions so far:**

- **Sources.** Coverage and order are planned from Kleinberg & Tardos (_Algorithm Design_), Bhargava (_Grokking
  Algorithms_) and McDowell (_Cracking the Coding Interview_). The books reach the generator only through
  hand-written syllabus briefs: no book text is sent to the API, lessons don't cite them, and none of their
  problems or exercises are reused.
- **Depth:** interview-first with light proofs: correctness gets a short informal "why it works" (invariant,
  greedy stays ahead, exchange argument), never formal proofs. The system prompt says so.
- **Size:** 181 lessons in `content/syllabus.yaml`. DSA Fundamentals: 18 units, 62 lessons (adds sorting and
  divide and conquer, weighted graphs, bit manipulation and math, hard problems / NP-completeness, and advanced
  topics: stable matching, network flow, randomized algorithms, rolling hashes). Interview Patterns: a
  "Solving Interview Problems" unit (framework, optimising, testing, behavioral) then 17 pattern units, each a
  recognition lesson plus easy, medium and hard coding lessons (72 lessons). System Design & CS Theory: OS,
  concurrency, networking, databases and SQL, caching, scaling, design walkthroughs, object-oriented design and
  C++ internals (47 lessons, all theory/concept).
- **Pattern tags.** Syllabus lessons may set `difficulty` and `tags` (coding only); the generator is told them
  and the build fails if `problem.yaml` disagrees. Every Patterns problem carries its pattern tag.
- **Pointer structures** (trees, graphs, linked lists) are passed as index arrays and edge lists, since the
  harness only supports scalars, strings and vectors; the system prompt fixes the encodings.
- **Pilot batch** (one unit per track, reviewed before the rest): DSA Complexity + Arrays & Hashing, Patterns
  Sliding Window, Systems Caching (15 lessons). Written in a Claude Code session rather than with `npm run generate`
  (no API key), in the same draft format, and checked the same way (`npm run check:content -- --drafts`: 22/22
  code checks; test expectations computed by independent brute-force scripts). Drafts wait for human approval at
  `/dev/review`.
- **Full draft** (after the pilot was approved): the remaining lessons were written the same way, so every one of the
  181 syllabus lessons now exists either approved in `content/` or as a draft in `content/_drafts/` (31 approved,
  150 drafts on 2026-12-06). `npm run check:content -- --drafts` passes (260/260 code checks across the drafts);
  every coding problem's tests come from a reference cross-checked against brute force on small inputs.

31. **DSA fundamentals.** Big-O, arrays and strings, hashing, two pointers, sliding window, stack/queue, linked lists, binary search, trees and BSTs, heaps, graphs (BFS/DFS/topological sort/union-find), recursion and backtracking, dynamic programming, greedy, intervals, tries.
32. **Interview patterns.** Pattern-recognition units with original problems, each tagged by pattern and difficulty.
33. **System design / CS theory.** Mostly cards and drills, no coding: complexity, OS, networking, databases, caching, scaling building blocks, and system design walkthroughs.
34. Content QA pass: every lesson approved, every problem's tests verified, and an editing pass on difficulty and wording.

### Phase 9 — Python runtime (done 2026-12-07: runtime, content model, app and all Python content)

**Decisions (2026-12-07):**

- **Full Python mirror.** Every lesson gets a Python version (notes, drills, cards, problem), not just the problems.
  Drills and cards have **one id in both languages** (one FSRS schedule, shown in the learner's language).
  C++-specific lessons get Python counterparts under the same id (`pythonTitle` / `pythonBrief` in the syllabus:
  Sorting in Python, a Python Internals unit). A **Python Foundations** unit (8 lessons, the C++ Foundations topics plus
  `collections`, `heapq` and `bisect`) sits next to C++ Foundations; both are always shown.
- **Language choice:** a default in Settings (`profiles.settings.language`, localStorage for guests) plus a C++/Python
  switch in the workspace; code, hints and the last result are kept per language.
- **Production:** Python content is written in-session as drafts for `/dev/review`, staged: Python Foundations and the
  problems' Python solutions first, then lesson mirrors unit by unit. Until a lesson has Python notes it is shown in
  C++ with a notice.
- **Pyodide is self-hosted** (`public/pyodide/<version>/`, copied from `node_modules` by `npm run build:pyodide`) and
  cached by the service worker like the C++ toolchain.

**Findings:**

- **Runtime.** Pyodide 314 (CPython 3.14.2), ~13 MB (WebAssembly 9.2 MB, standard library 2.5 MB). Loads in ~1–2 s
  from cache. Unlike the C++ exec worker, the Python worker stays warm between runs; a program can't be interrupted
  from inside without `SharedArrayBuffer` (needs cross-origin isolation), so a timeout terminates the worker and a
  fresh interpreter loads in the background. Recursion to depth 100,000 works (`sys.setrecursionlimit` is raised per
  run). A 10⁷-step loop takes ~3.3 s, 2–3× slower than native CPython.
- **Shared runner pieces.** The harness protocol (markers, input encoding, grading) moved to
  `src/runner/harness/protocol.ts`, and both runners share `src/runner/supervise.ts` (per-test clock, output
  streaming). The Python harness (`pyHarness.ts`) calls the snake_case function through a small `_keo` support
  module (`src/runner/python/support.ts`) that the browser and the Node checker both install: syntax errors become
  diagnostics in the clang format (`solution.py:L:C: error: …`), a missing function is a harness diagnostic naming the
  expected signature, and tracebacks are trimmed to the learner's own frames (with the source line, via `linecache`).
  Sets, tuples and generators are accepted as lists; in-place problems may mutate or return.
- **Time limits.** Python gets 3× the C++ limit (`PYTHON_TIME_FACTOR`), overridable in `problem/python.yaml`;
  `check:content` requires the Python reference's slowest test to fit in the C++ limit. Output is capped at 1 MiB in
  both languages, so big tests need small results (e.g. 3 × 10⁴ names, not 10⁵).
- **Content model.** Built lessons carry `language` (Foundations lessons) and `variants.python` (notes and drills/cards
  overriding by id); problems carry `starter`/`solution` per language and `python` (function, limit, reworded
  statement/editorial/hints). The client resolves a lesson per language (`src/content/resolve.ts`). **Overlay
  drafts** (a draft with no `notes.md`) add files to an approved lesson; approval copies them in and backs up what
  they replace. The review page previews either language and offers the missing variant files.
- **Progress.** A solve or give-up in either language counts for the problem: solve XP once, one review item, the
  solution unlocked in both. Re-solving from the review queue opens the learner's language.
- Testing: a Python e2e test (setting, syntax error, traceback, timeout and fresh interpreter, submit, switching
  language) on the fixture curriculum, whose problem now has Python files; Node tests run the harness in Pyodide.

**Status (2026-12-07):** all Python content is written and **approved** (at the user's request, in one batch rather
than one by one at `/dev/review`); every lesson and problem except the three C++ Foundations lessons now has Python:

- **Python Foundations:** 8 lessons.
- **Every problem in Python:** 83 overlay drafts (all problems except the three C++ Foundations ones, which stay C++).
  Each has `starter.py`, `solution.py` and a Python editorial; 15 have a reworded statement and 36 Python hints
  (camelCase names become snake_case, `from` becomes `from_`, and C++ details such as `long long`, overflow and
  `lower_bound` are reworded). No problem needed a longer Python time limit; the slowest reference test takes
  867 ms (`sorted-triples`).
- **Lesson mirrors: all of DSA Fundamentals** (62 lessons; C++ Foundations stays C++) have Python notes, drills and
  cards, including the new "Sorting in Python". Where C++ details don't carry over, the Python version says what Python
  does instead: ~10⁷ steps/s instead of 10⁸, no overflow but slow huge ints, `RecursionError` at depth 1,000, `bisect`
  for `lower_bound`, no built-in ordered map (sorted list + `bisect`, or a heap), `heapq` as a min-heap, `%` never
  negative, `x & 1 == 0` parsing as intended.
- **Lesson mirrors: all of Interview Patterns** (72 lessons in 18 units). Besides the conventions above: `heapq` with
  negated or tuple keys replaces `priority_queue` comparators, `collections.deque` drives every BFS, `nonlocal`/`global`
  replace captured lambdas in tree and backtracking recursion, explicit stacks are recommended wherever recursion could
  pass depth 1,000, `float("inf")` is the unreachable sentinel, and `O(n^2)`/`3^n` limits are lowered for Python speed.

- **Lesson mirrors: all of System Design** (46 lessons). Concurrency is rewritten around `threading` (the GIL, why
  `count += 1` still races, `with lock:`, `Condition.wait_for`, `queue.Queue`, `ThreadPoolExecutor`, lock ordering
  instead of `scoped_lock`); OOD uses `abc.ABC`, `Protocol`, dataclasses and enums; LRU uses `OrderedDict`; lessons
  with no language-specific content get an identical Python copy. The **Python Internals** unit is new writing under
  the C++ Internals ids: names and references, reference counting and context managers, dynamic dispatch and the MRO,
  copying and hashability, duck typing and type hints, and how the built-in containers work.

Not done: an editing pass on the batch-approved Python content (it was checked automatically, not read by a human),
generator support for Python
variants (`npm run generate` still writes C++ lessons only), and per-test run times. Content tooling got faster
along the way: a fast path for `tests.yaml` (30× quicker than the YAML parser) brings listing ~100 drafts down from
~60 s to ~13 s.

35. Add a Pyodide worker that uses the same runner interface as C++. Add Python starter code, harnesses and reference solutions to existing problems; generate them with the pipeline and review them. Add a language setting to the profile.

### Phase 10 — Polish & hardening ✅ (done 2026-12-08)

**Decisions (2026-12-08):**

- **Offline:** the app and all lessons are stored on first launch; the runtimes are stored the first time they're used,
  or ahead of time from Settings → Offline.
- **Keyboard:** global go-to shortcuts and a `?` help overlay, with full Tab/focus order. The Ctrl+P palette stays in
  the backlog.
- **Contrast:** the orange and teal tones may shift slightly to pass WCAG AA in both themes; the hues stay.
- **Cat touches:** paw-print streak calendar, twitching whiskers while a runtime downloads, a 404 cat, and rare puns in
  success toasts (on by default, with a Settings toggle). No new line icons.
- **Narrow windows:** the coding workspace stacks into tabs (statement, code, results) below a breakpoint.
- **Core-loop e2e:** runs against the local Supabase stack (`supabase start`) with two browser contexts as two
  devices, and is skipped when the stack isn't running.

36. Offline first: the app works without a connection from first launch (lessons, C++ and Python all run locally) and syncs progress when back online.
    - **Done (2026-12-08).** `public/sw.js` now stores the app shell and every lesson when it installs (275 files,
      12.4 MB: JS/CSS, woff2 fonts, icons, `content/`). `scripts/offline/` writes the list, with a hash per file,
      into the built worker, so each build is a new worker that downloads only the changed files, then the page
      offers a Reload. Pages are served from the store first, and the version a new one replaced is kept until the
      next update, so a tab still open on it can load its lazy chunks. Runtimes are cached on first use as before.
      Settings → Offline shows what's stored and downloads either runtime ahead of time. Offline without a stored
      runtime, the workspace says how to get one. Sync already queued changes offline (Phase 7).
    - e2e: `offline.spec.ts` (install, store Python, go offline, open lessons, solve in Python, C++ explains it isn't
      stored). Other specs block the service worker, except `problem.spec.ts`, which checks toolchain caching.
37. Keyboard-first navigation throughout.
    - **Done (2026-12-08).** `g` then `h`/`r`/`c`/`s` go to Home, Review, Cards and Stats; Ctrl+, opens Settings; `?` (or
      the keyboard button in the status bar) lists every shortcut, including the drill, review and workspace keys that
      already existed (`src/app/shortcuts.ts` is the list). Shortcuts stay out of text fields, selects, the editor and
      dialogs. A "Skip to content" link is the first Tab stop, and after navigating, focus moves to the page. The
      curriculum tree is a single Tab stop (the open lesson) navigated like a file explorer: ↑/↓, ←/→ to collapse,
      expand or step out, Home/End. The code editor never traps Tab (it indents with Ctrl+] / Ctrl+[).
    - Tests: `e2e/keyboard.spec.ts`, and a tree unit test.
38. Accessibility pass (WCAG AA contrast with the orange/teal palette).
    - **Done (2026-12-08).** Same hues, adjusted tones: faint text, dark-theme danger, and in light the orange, teal,
      warning, info and accent-text shades now reach 4.5:1 as text on every surface and on their own tints (callout
      titles, badges). White on the light orange button is 4.9:1. Solid danger fills use a new `--danger-strong`.
      Form fields get a 3:1 `--border-input` outline (WCAG 1.4.11). The code editor no longer uses CodeMirror's
      built-in themes: it is styled from tokens, with AA-checked `--syn-*` syntax colors in both themes. The
      "example" callout's purple has a light-theme shade. GFM task-list checkboxes have names, and the 404 page has an
      h1.
    - Tests: `scripts/a11y/contrast.test.ts` checks every text, tint, button, focus-ring, field-outline and syntax
      pair in both themes from `tokens.css`; `e2e/a11y.spec.ts` runs axe (WCAG 2.1 A/AA) on nine screens plus an
      answered drill, in both themes (`@axe-core/playwright`). Shiki-highlighted lesson code keeps the GitHub themes'
      colors and isn't scanned.
39. **Subtle cat theme.** The logo is a cat's nose and whiskers; carry that through the app with small touches that reward a second look, never get in the way, and stay true to the calm Obsidian-like feel. Rules: no mascot pop-ups, no sounds, at most one cat touch per screen, never in error messages or while answering a question, and all motion respects `prefers-reduced-motion`. Candidate touches:
    - Empty states: a curled-up sleeping cat when no reviews are due ("All caught up").
    - Lesson complete: a small paw-print stamp next to the XP.
    - Streak calendar: paw prints for practiced days.
    - Loading: whiskers that twitch while the C++ toolchain downloads.
    - Not found page: a cat that has knocked something off the table.
    - Copy: a rare, gentle pun in success toasts only (e.g. "Purr-fect run"), with a Settings toggle to turn playful copy off.
    - Icons in the logo's line style (paw, whisker dividers) where a generic icon would otherwise go.
    - **Done (2026-12-08):** paw prints on the streak calendar's met days (alternating, like a walk); the logo's face
      with whiskers that twitch every few seconds while a runtime downloads (still under reduced motion); a cat on a
      table edge above a tipped-over mug on the 404 page; and a pun in roughly one success toast in four that has
      nothing else to say ("Purr-fect.", "Claw-some."…), with Settings → Appearance → Playful copy to turn them off
      (on by default, saved on the device). Line-style icons were left out. All drawings are in `Cat.tsx` and shown in
      the UI gallery.
40. Small-window layout: review and drill screens work in a narrow or half-screen window; the coding workspace needs a wide one.
    - **Done (2026-12-08).** Below 1200px wide (a half-screen window) the right panel (outline, unit progress) opens over
      the page as a drawer instead of docking, so lessons, drills and review keep a readable column; the sidebar still
      docks. Mobile (under 768px) is unchanged. The workspace measures itself rather than the window: under 760px
      (a narrow window, or a wider one with the sidebar open) the problem, code and result become tabs (←/→ between
      them, a hint to widen the window), and it goes side by side again when there's room. Code blocks' language label
      now has a background, so it no longer overlaps a long first line.
    - Tests: `e2e/narrow.spec.ts` (960px: drawer panel and stacked or split workspace; 400px: lesson, drills and a
      review with no sideways scrolling).
41. Performance budget: code-splitting, plus lazy loading of the runtimes and content per track.
    - **Done (2026-12-08).** The first download went from 303 kB to 189 kB of gzipped JavaScript (994 kB → 605 kB
      raw). The Supabase client (~57 kB gz) loads only when this browser has a session to restore, is completing a
      sign-in, or the learner signs in (or another tab does), so guests never fetch it and start without a "loading"
      state. Every page except Home and Not found is a lazy route; the backup code and its zod schemas load only on
      export or import. Already lazy: the runtimes, the editor, the Markdown/KaTeX renderer, highlighter grammars and
      lesson content (one file per lesson; `curriculum.json` is 31 kB). KaTeX stays with the renderer since three
      lessons in four use math.
    - **Budget** (`scripts/perf/budget.ts`, checked by every `vite build`, which fails when over): entry JS 210 kB
      gz, entry CSS 25 kB gz, any lazy chunk 220 kB gz (the editor is 189), 16 MB stored offline (12.4 now).
      Highlighter grammars and the runtimes are exempt. `KEO_SKIP_BUDGET=1` builds anyway, to measure.
42. End-to-end Playwright tests for the core loop: sign in → lesson → drill → code → review → sync → second device sees progress.
    - **Done (2026-12-08), passing against Keo's local stack.** `e2e/core-loop.spec.ts` signs in with an emailed
      code (read from the local stack's mail server), does a lesson and its drills, solves in Python, reviews a card and
      syncs. Then a second browser context signs in to the same account and checks the XP, due count, finished lesson,
      solved problem with its code, language setting, card list and today's review count all match the first. It
      runs only with `KEO_E2E_SUPABASE_URL`/`KEO_E2E_SUPABASE_ANON_KEY` set, refuses non-local URLs and stacks
      without Keo's tables, and is skipped otherwise (docs/supabase-setup.md §7). Keo's local stack uses ports 553xx,
      so it runs next to another project's stack on the default ports, and its email templates carry the code like
      the hosted project's. Running it here took the CLI's Linux binary in WSL (Docker is only there) and setting the
      hosted PostgREST version pin aside (no image exists for it yet).

### Phase 11 — Desktop app & launch (code done 2026-12-08; setup by hand and the launch remain)

43. **Desktop app with Tauri** (Windows first). Wrap the existing Vite build in a Tauri 2 window, so there is one codebase.
    - Ship the C++ toolchain, the precompiled header, Pyodide and all lesson content inside the installer: no first-run download, fully offline after install (~150 MB installer, mostly runtimes).
    - Progress stays in the app's local database (IndexedDB in WebView2) and syncs to Supabase as today.
    - Desktop basics: remembered window size and position, a single running instance, a minimal app menu, and external links (Ko-fi, docs) opening in the system browser.
    - **Done (2026-12-08).** `src-tauri/` wraps `dist/` in a Tauri 2 window (identifier `dev.zemphis.keo`, version
      from `package.json`, now 0.1.0). Everything in `dist/`, including the C++ toolchain, the precompiled header,
      Pyodide and every lesson, is compiled into `keo.exe`: the NSIS installer is **40 MB** (brotli shrinks the
      runtimes far more than expected), and nothing is downloaded on first run. The page detects the shell at
      runtime (`src/desktop/platform.ts`), so one build serves both: in the app the service worker is skipped,
      Settings → Offline says everything is included, and every off-site link (Ko-fi, lesson links) opens in the
      system browser. Window size, position and maximized state are restored (window-state plugin); a second launch
      focuses the running window (single-instance plugin); the menu has File (Settings, Exit), View (Reload) and Help
      (keyboard shortcuts, GitHub, report a problem, Ko-fi, About). A strict CSP allows only the app itself, WASM and
      Supabase. The app icon is the logo on a rounded dark tile (`npm run build:brand`, then `npx tauri icon`).
    - Checked in the release build by driving WebView2 over its debugging port: no console errors; a C++ problem
      compiles (1.65 s) and runs, 5.2 s for the first run including loading the toolchain; Python warms up in 2.8 s
      and runs; one instance; window state saved on close. Commands: `npm run desktop` (dev, hot reload) and
      `npm run desktop:build` (installer in `src-tauri/target/release/bundle/nsis/`). Building needs Rust and the
      VS C++ Build Tools.
44. **Desktop sign-in.** Google sign-in opens the system browser and returns through a `keo://auth/callback` deep link (Tauri deep-link plugin, PKCE as now). Email sign-in uses the one-time code, which already works without leaving the app. Publish the Google OAuth consent screen, add the privacy policy and terms pages Google requires, and register the deep-link redirect in Supabase and Google.
    - **Done (2026-12-08), code side.** In the app, Google sign-in asks Supabase for the consent URL
      (`skipBrowserRedirect`) and opens it in the system browser; the sign-in page says to continue there. Supabase
      redirects to `keo://auth/callback?code=…`; the deep-link plugin hands it to the page (or a second launch hands
      it to the running window through single-instance), and `src/desktop/signIn.ts` swaps the code for a session with
      the PKCE verifier stored when the sign-in started, then goes where the learner was headed. Errors land on the
      callback page. The email link uses the same `keo://` redirect, and the emailed code works as before. The
      installer registers `keo://` (development builds register themselves).
    - Checked in the release build: links delivered while Keo runs and as the launch argument (Keo closed) both
      reach the page; a cancelled consent and a code without its verifier show a readable error. The Google round
      trip itself needs `keo://auth/callback` in the project's redirect URLs. **By hand** (docs/supabase-setup.md
      §8): add that redirect, publish the consent screen with the privacy policy and terms pages (step 48's
      `site/`), and set up the production project.
45. **Installer, releases and updates.** GitHub Actions builds the Windows installer on each version tag and attaches it to a GitHub Release. The Tauri updater checks those releases and installs signed updates. Without a code-signing certificate, Windows SmartScreen shows an "unknown publisher" warning on first install; buy one if that proves to put people off. A universal macOS build joined it on 2026-12-09 (see below); Linux comes later.
    - **Accounts work out of the box:** the release build bakes in the project URL and anon key (public by design; row-level security keeps each user's data private), passed to the build job from GitHub repository secrets as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Users never set up keys. The `service_role` key never goes into the app or the release job.
    - Builds without the keys (forks, CI test builds) keep running in guest-only mode, as now.
    - **Done (2026-12-08), code side.** `.github/workflows/release.yml` runs on a `v*` tag (it fails if the tag doesn't
      match `package.json`): it builds on `windows-latest` with tauri-action, signs an update bundle
      (`src-tauri/tauri.release.conf.json` turns that on, so local builds need no key), and attaches the installer,
      its `.sig` and `latest.json` to a **draft** release with the SmartScreen note and each file's SHA-256. The
      Supabase URL and anon key (and the Turnstile site key) come from repository secrets; without them the build is
      guest-only. In the app, `src/desktop/updates.ts` checks `releases/latest/download/latest.json` 15 s after
      start, every 6 hours and from Help → Check for updates, and offers the update in a toast that stays until
      dismissed. Install runs the NSIS installer in passive mode and Keo restarts on the new version. The signing key
      pair was generated into `%USERPROFILE%\.tauri` (outside the repo); its public half is in `tauri.conf.json`.
      `npm version` also syncs `src-tauri/Cargo.toml`. How-to: `docs/desktop.md`.
    - Checked end to end on this PC: installed a 0.1.0 build pointed at a local update server, earned 15 XP in it,
      served a signed 0.1.1 with its `latest.json`, and the app offered the update, installed it and restarted as
      0.1.1 with the 15 XP still there. Then uninstalled. **By hand:** add the `TAURI_SIGNING_PRIVATE_KEY`,
      `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` and `VITE_*` secrets, back the key up, and run the first tagged release.
    - **macOS (2026-12-09), code side.** One universal `.dmg` (Apple Silicon and Intel, macOS 12+), ad-hoc signed
      and not notarized (no Apple Developer account yet; the release notes explain Open Anyway).
      `src-tauri/tauri.macos.conf.json` adds the targets; `release.yml` gains a macOS job that runs after the Windows
      one and adds the `.dmg`, the signed `.app.tar.gz` and the darwin entries in `latest.json` to the same draft
      release. `macos-build.yml` builds a test `.dmg` artifact from any branch. The app has a proper macOS menu bar
      (app menu with Settings Cmd+, and Quit Cmd+Q, plus Edit, so copy and paste work), and the captcha page accepts
      the macOS origin `tauri://localhost`. **To check on a Mac:** install and open past Gatekeeper, C++ and Python
      runs, offline, Turnstile email sign-in, Google sign-in through `keo://` (app running and closed), window state,
      menus, and an update from one published release to the next.
46. Supabase hardening: review row-level security on every table, set auth rate limits (and optionally a sign-up CAPTCHA, since the anon key is public), and turn on backups if the plan allows. Watch free-tier usage. Apply database migrations to prod from CI.
    - **Done (2026-12-08), code side.** RLS review: every table has row-level security with own-row policies,
      `review_log` is append-only, `daily_stats_deltas` is reachable only through `apply_daily_deltas()`, anon has
      no grants, and the security definer functions pin an empty `search_path`. A new migration caps
      `profiles.settings` at 16 kB and revokes the sync trigger function's default PUBLIC execute.
      `supabase/tests/audit.pglite.test.ts` now checks all of this for every future migration. Email sign-in has a
      Cloudflare Turnstile check (`src/auth/Captcha.tsx`): the widget runs on the Pages site (`site/captcha/`) in a
      frame, since the desktop page can't be a Turnstile hostname, and posts its one-time token back (origin-checked
      both ways). It's on only in builds with `VITE_TURNSTILE_SITE_KEY`. Checked with Cloudflare's test key in the
      browser: the token arrives and the send button enables. `.github/workflows/migrate.yml` tests and then pushes
      migrations to production from `main` (a `production` environment with a reviewer). `supabase/queries/usage.sql`
      watches free-tier usage.
    - **By hand** (docs/supabase-setup.md §8d): custom SMTP, the rate limits, the Turnstile widget and secrets
      (switch CAPTCHA on only after a release with the site key), the `production` environment's secrets, and Pro
      for backups once people rely on sync. The free plan has no backups.
47. Add privacy-friendly analytics, or none.
    - **Decided (2026-12-08): none.** Keo sends no analytics, telemetry or crash reports; the only requests it makes
      on its own are Supabase sync (signed in) and the update check to GitHub Releases. Adoption is measured from
      the releases' download counts (`gh release view --json assets`), feedback comes through GitHub issues, and
      the privacy policy says so. Revisit only with an opt-in toggle, off by default.
48. Open-source repo with a README (download link, screenshots), CONTRIBUTING guide and a content style guide.
    - **Done (2026-12-08), except README and CONTRIBUTING (written by hand).** `docs/content-style.md` is the content
      style guide for contributors (audience, voice, notes, drills, cards, original problems, inclusive examples, a
      pre-PR checklist), consistent with the generator's prompt. `site/` is Keo's public site on GitHub Pages
      (`.github/workflows/pages.yml`): a home page with the download link, the privacy policy and terms Google's
      consent screen needs, and the Turnstile check page. It uses the app's palette in dark and light and works at
      phone width. The sign-in page links the terms and privacy policy.
49. Launch: demo GIFs on the README and GitHub Release, and posts on Show HN, r/cscareerquestions and dev communities.
    - **Kit ready (2026-12-08); the launch itself is by hand.** `docs/launch.md` has the pre-launch checklist (clean-PC
      offline test, update test, consent screen, Supabase hardening, Pages), four demo GIFs to record, the
      SmartScreen note, and drafts for Show HN, r/cscareerquestions and dev communities, plus what to watch in the
      first week.

### After launch (backlog)

- User-created notes and decks, saved to the user's account.
- Community content packs: PRs to the content repo, or shared decks.
- Obsidian-style multi-tab main pane (open several lessons side by side, tabs saved across visits).
- Obsidian extras: `[[wikilinks]]` and backlinks between concepts, a graph view colored by mastery, a Ctrl+P command palette.
- Optional live AI hints through a Supabase Edge Function, now that there is a backend and logins.
- Leaderboards and following friends, built on the existing accounts.
- A Linux build of the desktop app (and notarizing the macOS one with an Apple Developer ID).
- ~~A hosted web version~~: done 2026-12-09 as the installable web app on GitHub Pages (docs/web.md). Store apps for iPhone and Android (Tauri mobile) could follow if people use it on phones.

---

## Top risks

- **C++ in WASM size and speed.** De-risked in step 2. If it is too slow, swap the order to ship Python first; the shared runner interface makes this a low-cost change.
- **Quality of AI-generated content.** Mitigated by the review gate and by automatically checking that every reference solution passes its tests.
- **Sync bugs and data leaks.** Mitigated by row-level security tests, simple newest-change-wins rules, and an append-only review log that can rebuild card states.
- **Supabase free-tier limits.** Content is static, so only small user rows hit the database. Free projects pause after a week with no activity, which stops being an issue once there is steady traffic; otherwise upgrade to Pro.
- **Installer size and SmartScreen.** ~150 MB is large but normal for an app with two language runtimes. Without code signing, Windows warns on first install; the README should explain the warning.
- **Copyright.** All problems are original. LeetCode is used only as inspiration for topic coverage.

## Verification

Each phase ends with:

- Vitest unit tests on pure logic: scheduling, streak calculation, sync merging, drill grading.
- Row-level security tests against the local Supabase stack.
- A content build that validates the schema and runs every reference solution.
- A Playwright end-to-end run of the core loop.
- A manual check in the dev server (`npm run dev`), and from Phase 11 in the desktop app.

Launch readiness means:

- A fresh install on a clean Windows PC works with no internet connection: lessons, reviews, C++ and Python.
- Signing in with Google works from the installed app.
- Updating from the previous release keeps all progress.
- Progress made on one device appears on another after signing in there.
- A review done offline syncs correctly once back online.
- All CI checks pass.
