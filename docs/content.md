# Writing and shipping content

Lessons are files in `content/`, validated and built into `public/content/*.json`, which the app loads on demand.
Content is licensed CC BY-SA 4.0.

## The pipeline

```
content/syllabus.yaml ──npm run generate──▶ content/_drafts/<id>/ ──/dev/review──▶ content/<track>/<unit>/<id>/
  (hand-written outline)   (Claude, + checks)     (git-ignored)      (edit, check,      (committed)
                                                                       approve)            │
                                                       npm run build:content / dev server ▼
                                                                                  public/content/*.json
```

1. **Outline** the lesson in `content/syllabus.yaml` (id, title, kind, brief, prerequisites; coding lessons may
   also set `difficulty` and `tags`, which the problem must match).
2. **Generate** a draft: `npm run generate -- <lesson-id>` (or `--next 3`). The script validates the draft, compiles
   and runs its code, and sends any problems back to the model for up to two repair rounds.
3. **Review** at `http://localhost:5173/dev/review` (`npm run dev`): read the preview, fix files in the editor, run
   the code checks, tick the checklist, and approve. Approval formats the Markdown and YAML with Prettier
   (the generator also formats each draft it writes) and moves the folder into `content/`.
4. **Commit** the new lesson folder and `content/ids.lock.json`.

You can also write or edit lesson folders by hand; the same rules apply.

## Generator setup

Put an API key in `.env.local` (git-ignored; the generator reads only `ANTHROPIC_API_KEY` from it, and Vite never
exposes it because it has no `VITE_` prefix):

```sh
ANTHROPIC_API_KEY=sk-ant-...
```

Or sign in once with `ant auth login`. Options: `--model` (default `claude-opus-5-5`), `--effort` (default `high`),
`--repairs` (default 2), `--force` (replace an existing draft), `--print-prompt` (show the prompts, no API call).
The script prints token usage and a cost estimate for each call. Each run's replies are logged in `content/_drafts/_logs/`. The prompts live in `tools/generate/prompts/`: `system.md` is
the authoring guide (format, style, rules), and `concept.md`, `coding.md`, `theory.md` add per-kind instructions.

## Lesson folder

```
content/dsa/dsa-arrays/hash-maps/
  notes.md            frontmatter (id, version) + the concept note
  drills.yaml         list of drills
  cards.yaml          list of review cards
  problem/            coding lessons only
    problem.yaml      id, title, difficulty, tags, signature, compare, timeLimitMs, three hints
    statement.md
    starter.cpp       the function stub the user starts from
    solution.cpp      reference solution, run against every test
    editorial.md
    tests.yaml        visible (≥2) and hidden (≥3) tests
```

The full schema is `src/content/schema.ts`; `tools/generate/prompts/system.md` documents every field with
examples. The folder must sit at `content/<track-id>/<unit-id>/<lesson-id>/` as placed in the syllabus. Lessons
appear in the app only once their folder exists; units and tracks with no lessons yet are hidden.

### Cards

Completing a lesson adds its cards to the learner's review queue (`/review`). Four types:

- `basic`: Markdown front and back.
- `cloze`: Markdown `text` where every `{{deletion}}` is hidden as […] and revealed together; optional `extra`
  shows after. A deletion can't contain or sit inside inline `code` (the build rejects it).
- `code-recall`: the learner writes the snippet in an editor, then compares it with `back`. Keep `back` short.
- `complexity-recall`: the learner types `time` and `space`; the app checks them leniently (`n^2` = `O(n²)`,
  `n log n` = `n*log(n)`, sums and products in any order) as a hint, and the learner still rates the card.

A card's id must never change once shipped: it keys the learner's schedule and review history. Bump `version` for
wording changes; the schedule is kept.

### Problems

The user writes one free function. The harness (`src/runner/harness/cppHarness.ts`) generates `main()`, reads the
test arguments, calls the function and compares the result, so starters and solutions never define `main` or do
I/O. Supported types: `int`, `long long`, `double`, `bool`, `char`, `string` and `vector<T>` of these (nested).
`returns: void` with `compare.output: <param>` checks a parameter after the call (in-place problems), and
`compare.mode: unordered` accepts the top-level list in any order. Doubles compare within 1e-6.

In the app, **Run** checks the visible tests (write them as the statement's examples) and **Submit** checks all of
them; each test gets `timeLimitMs` on its own. The three hints are shown one at a time: a nudge, the key idea, then
nearly the solution. `editorial.md` and `solution.cpp` are shown once the learner solves the problem or gives up.

Problems must be **original**: never copied or lightly reworded from LeetCode or anywhere else. The review
checklist asks you to confirm this for every coding lesson.

## Ids and versions

- Track, unit, lesson and problem ids are global kebab-case slugs. Card and drill ids are `<lesson-id>:<slug>`.
  The card slug `problem` is reserved: the app schedules a lesson's problem for review as `<lesson-id>:problem`.
- User progress is keyed by these ids, so **never rename a shipped id**. `content/ids.lock.json` records every
  lesson, problem and card id that has shipped; the build fails if one disappears. To remove one on purpose, move
  it to `retired` in the lock file (its progress is then dropped) — retired ids can't be reused.
- Bump an item's `version` when its meaning changes enough that old progress no longer fits (later phases use it
  to reset scheduling).

## Links

Notes, drills, cards, statements and editorials may link to `https://…` or to another approved lesson as
`/lesson/<id>`. Anything else fails the build.

## Commands

| Command                                 | What it does                                                               |
| --------------------------------------- | -------------------------------------------------------------------------- |
| `npm run build:content`                 | Validate and build `public/content/`; add new ids to `ids.lock.json`       |
| `npm run build:content -- --check`      | Validate only; fail if `ids.lock.json` is out of date                      |
| `npm run check:content`                 | Also compile and run every solution, starter and predict-output drill (CI) |
| `npm run check:content -- --drafts`     | The same for drafts                                                        |
| `npm run generate -- <id…> \| --next N` | Generate drafts                                                            |

`npm run dev` rebuilds content whenever a file in `content/` changes (drafts excluded) and shows problems in the
error overlay. Passing code checks are cached in `node_modules/.cache/keo/` until the code, tests or toolchain
change. The Playwright tests build a fixed fixture curriculum (`e2e/fixtures/content/`) instead of the real one.
