// The performance budget (ROADMAP step 41), checked after every `vite build`: a build over budget fails, so the first
// load stays small. Sizes are gzip, what a browser downloads; the runtimes (C++ toolchain, Pyodide) and the code
// highlighter's grammars load on demand and aren't counted here.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import type { Plugin, ResolvedConfig } from 'vite';
import { classify } from '../offline/manifest.ts';

export const BUDGET = {
  /** The JavaScript index.html loads before anything shows. */
  entryJsKb: 210,
  /** The CSS index.html loads. */
  entryCssKb: 25,
  /** Any single chunk loaded later (a page, the editor, the Markdown renderer); grammars and runtimes excepted. */
  lazyChunkKb: 220,
  /** Everything the service worker stores on first launch (raw bytes: what lands on disk). */
  offlineMb: 16,
};

/** Highlighter grammars and themes: big (the C++ grammar is 870 kB) but fetched one at a time when a lesson needs them. */
const GRAMMAR = /^(cpp|c|python|typescript|javascript|bash|sql|json|github-[\w-]+|engine-[\w-]+)-[\w-]{8}\.js$/;

const gz = (path: string) => gzipSync(readFileSync(path)).length / 1024;

export interface BudgetReport {
  entryJsKb: number;
  entryCssKb: number;
  largestLazy: { file: string; kb: number };
  offlineMb: number;
  over: string[];
}

export function checkBudget(outDir: string, budget = BUDGET): BudgetReport {
  const html = readFileSync(join(outDir, 'index.html'), 'utf8');
  const refs = (re: RegExp) => [...html.matchAll(re)].map((m) => m[1].replace(/^.*?assets\//, 'assets/'));
  const entryJs = refs(/<script[^>]+src="([^"]+\.js)"/g);
  const preloads = refs(/<link[^>]+rel="modulepreload"[^>]+href="([^"]+\.js)"/g);
  const entryCss = refs(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+\.css)"/g);
  const first = new Set([...entryJs, ...preloads]);
  const sum = (files: string[]) => files.reduce((s, f) => s + gz(join(outDir, f)), 0);

  let largestLazy = { file: '', kb: 0 };
  for (const name of readdirSync(join(outDir, 'assets'))) {
    const file = `assets/${name}`;
    if (!name.endsWith('.js') || first.has(file) || GRAMMAR.test(name) || /\.worker-/.test(name)) continue;
    if (classify(file) !== 'precache') continue;
    const kb = gz(join(outDir, file));
    if (kb > largestLazy.kb) largestLazy = { file, kb };
  }

  let offline = 0;
  const walk = (dir: string, rel = '') => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      const path = rel ? `${rel}/${name}` : name;
      if (statSync(full).isDirectory()) walk(full, path);
      else if (classify(path) === 'precache') offline += statSync(full).size;
    }
  };
  walk(outDir);

  const report: BudgetReport = {
    entryJsKb: sum([...first]),
    entryCssKb: sum(entryCss),
    largestLazy,
    offlineMb: offline / 1e6,
    over: [],
  };
  const check = (what: string, value: number, max: number, unit: string) => {
    if (value > max) report.over.push(`${what}: ${value.toFixed(1)} ${unit} (budget ${max} ${unit})`);
  };
  check('entry JavaScript', report.entryJsKb, budget.entryJsKb, 'kB gz');
  check('entry CSS', report.entryCssKb, budget.entryCssKb, 'kB gz');
  check(`largest lazy chunk (${largestLazy.file})`, largestLazy.kb, budget.lazyChunkKb, 'kB gz');
  check('stored for offline use', report.offlineMb, budget.offlineMb, 'MB');
  return report;
}

/** Fails `vite build` when the build is over budget. Set KEO_SKIP_BUDGET=1 to build anyway (e.g. to measure). */
export function budgetPlugin(): Plugin {
  let config: ResolvedConfig;
  return {
    name: 'keo-budget',
    apply: 'build',
    configResolved(c) {
      config = c;
    },
    closeBundle() {
      const r = checkBudget(join(config.root, config.build.outDir));
      config.logger.info(
        `keo-budget: entry ${r.entryJsKb.toFixed(0)} kB JS + ${r.entryCssKb.toFixed(0)} kB CSS gz; ` +
          `largest lazy chunk ${r.largestLazy.kb.toFixed(0)} kB gz; ${r.offlineMb.toFixed(1)} MB stored offline`,
      );
      if (r.over.length && !process.env.KEO_SKIP_BUDGET)
        throw new Error(`Over the performance budget (scripts/perf/budget.ts):\n  ${r.over.join('\n  ')}`);
    },
  };
}
