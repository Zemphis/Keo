// Runs the code inside a built lesson: the reference solution against every test, the starter (must compile),
// and every predict-output drill (its stated answer must be what the program prints).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import * as clang from '@yowasp/clang';
import type { BuiltLesson, BuiltProblem } from '../../src/content/schema.ts';
import {
  buildCppHarness,
  encodeTestInput,
  HARNESS_VERSION,
  parseHarnessOutput,
  resultsEqual,
  resultType,
} from '../../src/runner/harness/cppHarness.ts';
import { COMPILE_FLAGS, compileCpp, execWasm } from './cppNode.ts';

// Exported at runtime but missing from the package's type declarations.
const clangVersion = (clang as unknown as { version: string }).version;

export interface CheckResult {
  /** e.g. `hash-maps/problem solution`, `hash-maps:loop-output`. */
  item: string;
  ok: boolean;
  /** One-line summary. */
  message: string;
  /** Multi-line details for failures (diagnostics, diffs). */
  details?: string;
  cached?: boolean;
}

const fmt = (v: unknown) => JSON.stringify(v);
const clip = (s: string, n = 2000) => (s.length > n ? s.slice(0, n) + '\n…' : s);

export async function checkProblem(root: string, lessonId: string, p: BuiltProblem): Promise<CheckResult[]> {
  const opts = { signature: p.signature, output: p.compare.output };
  const results: CheckResult[] = [];
  const outType = resultType(opts);

  // Reference solution against all tests.
  {
    const item = `${lessonId}/problem solution`;
    const compiled = await compileCpp(root, buildCppHarness(p.solution.cpp, opts));
    if (!compiled.ok) {
      results.push({ item, ok: false, message: 'solution does not compile', details: clip(compiled.diagnostics) });
    } else {
      const timeout = Math.min(30_000, p.timeLimitMs * Math.max(1, p.tests.length));
      const run = await execWasm(compiled.wasm, encodeTestInput(p.tests), timeout);
      const outputs = parseHarnessOutput(run.stdout);
      const failures: string[] = [];
      p.tests.forEach((t, i) => {
        const label = `test ${i}${t.name ? ` (${t.name})` : ''}${t.hidden ? ' [hidden]' : ''}`;
        const got = outputs[i];
        if (!got || got.result === undefined) {
          failures.push(
            `${label}: no result (${run.status}${run.stderr ? `: ${run.stderr.trim().split('\n').pop()}` : ''})`,
          );
        } else if (!resultsEqual(outType, t.expected, got.result, p.compare.mode)) {
          failures.push(
            `${label}: args ${fmt(t.args)}\n    expected ${fmt(t.expected)}\n    got      ${fmt(got.result)}`,
          );
        }
      });
      if (failures.length)
        results.push({
          item,
          ok: false,
          message: `solution fails ${failures.length} of ${p.tests.length} tests`,
          details: clip(failures.join('\n')),
        });
      else
        results.push({
          item,
          ok: true,
          message: `solution passes all ${p.tests.length} tests (${run.ms.toFixed(0)} ms)`,
        });
    }
  }

  // Starter compiles (it is expected to fail the tests).
  {
    const item = `${lessonId}/problem starter`;
    const compiled = await compileCpp(root, buildCppHarness(p.starter.cpp, opts));
    results.push(
      compiled.ok
        ? { item, ok: true, message: 'starter compiles' }
        : { item, ok: false, message: 'starter does not compile', details: clip(compiled.diagnostics) },
    );
  }
  return results;
}

const normalizeOutput = (s: string) =>
  s
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trimEnd())
    .join('\n')
    .replace(/\n+$/, '');

export async function checkPredictOutput(root: string, id: string, code: string, answer: string): Promise<CheckResult> {
  const compiled = await compileCpp(root, code);
  if (!compiled.ok)
    return { item: id, ok: false, message: 'code does not compile', details: clip(compiled.diagnostics) };
  const run = await execWasm(compiled.wasm, '', 5000);
  if (run.status !== 'ok')
    return { item: id, ok: false, message: `program ended with ${run.status}`, details: clip(run.stderr) };
  if (normalizeOutput(run.stdout) !== normalizeOutput(answer))
    return {
      item: id,
      ok: false,
      message: 'stated answer differs from the real output',
      details: `answer: ${fmt(answer)}\nactual: ${fmt(run.stdout)}`,
    };
  return { item: id, ok: true, message: 'answer matches the program output' };
}

// ---------------------------------------------------------------------------------------------------------------
// Cache: a passing check is skipped next time while its inputs, the harness and the toolchain are unchanged.

type Cache = Record<string, true>;

function cacheFile(root: string) {
  return join(root, 'node_modules', '.cache', 'keo', 'content-check.json');
}

function loadCache(root: string): Cache {
  try {
    return JSON.parse(readFileSync(cacheFile(root), 'utf8')) as Cache;
  } catch {
    return {};
  }
}

function saveCache(root: string, cache: Cache) {
  const file = cacheFile(root);
  if (!existsSync(dirname(file))) mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(cache));
}

const keyOf = (value: unknown) =>
  createHash('sha256').update(JSON.stringify({ value, HARNESS_VERSION, clangVersion, COMPILE_FLAGS })).digest('hex');

export interface CheckLessonOptions {
  root: string;
  useCache?: boolean;
  /** Called as each result arrives (for progress output). */
  onResult?: (r: CheckResult) => void;
}

export async function checkLesson(lesson: BuiltLesson, { root, useCache = true, onResult }: CheckLessonOptions) {
  const cache = useCache ? loadCache(root) : {};
  const results: CheckResult[] = [];
  const push = (r: CheckResult) => {
    results.push(r);
    onResult?.(r);
  };

  const jobs: { key: string; items: string[]; run: () => Promise<CheckResult[]> }[] = [];
  if (lesson.problem) {
    const p = lesson.problem;
    jobs.push({
      key: keyOf({ problem: p }),
      items: [`${lesson.id}/problem solution`, `${lesson.id}/problem starter`],
      run: () => checkProblem(root, lesson.id, p),
    });
  }
  for (const d of lesson.drills)
    if (d.type === 'predict-output')
      jobs.push({
        key: keyOf({ code: d.code, answer: d.answer }),
        items: [d.id],
        run: async () => [await checkPredictOutput(root, d.id, d.code, d.answer)],
      });

  for (const job of jobs) {
    if (cache[job.key]) {
      for (const item of job.items) push({ item, ok: true, message: 'unchanged since last pass', cached: true });
      continue;
    }
    const rs = await job.run();
    rs.forEach(push);
    if (rs.every((r) => r.ok)) cache[job.key] = true;
  }
  if (useCache) saveCache(root, cache);
  return results;
}
