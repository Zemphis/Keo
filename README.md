# Keo

Learn coding concepts for technical interviews step by step: short lessons and drills, spaced-repetition review, and
coding problems you solve in C++ (Python later), all in the browser.

See [ROADMAP.md](ROADMAP.md) for the plan. The project is in **Phase 0**: the riskiest building blocks are proven on a
dev page, and there is no real UI yet.

## Getting started

Requires Node 22+.

```sh
npm install
npm run dev        # builds the precompiled C++ header on first run (~30 s), then starts Vite on :5173
```

To connect Supabase, copy `.env.example` to `.env.local` and fill in the project URL and anon key.

## Scripts

| Script                   | What it does                                                        |
| ------------------------ | ------------------------------------------------------------------- |
| `npm run dev`            | Dev server                                                          |
| `npm run build`          | Production build into `dist/`                                       |
| `npm test`               | Unit tests (Vitest)                                                 |
| `npm run test:e2e`       | Browser tests (Playwright) against the production build             |
| `npm run lint`           | Lint (oxlint)                                                       |
| `npm run typecheck`      | TypeScript                                                          |
| `npm run format`         | Format with Prettier                                                |
| `npm run build:pch`      | Rebuild the precompiled STL header (automatic in `dev` and `build`) |
| `npm run spike:cpp-node` | Time the C++ compiler under Node                                    |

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
src/runner/     code runners (C++ now, Python later)
src/srs/        spaced-repetition scheduler (FSRS via ts-fsrs)
src/lib/        shared clients (Supabase)
src/spikes/     Phase 0 dev page components
scripts/        build-time scripts
supabase/       Supabase config and SQL migrations
e2e/            Playwright tests
```

## License

Code: [MIT](LICENSE). Lesson content (from Phase 3) will be CC BY-SA 4.0.
