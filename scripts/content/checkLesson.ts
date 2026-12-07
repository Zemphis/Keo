// Runs the code inside a built lesson: the reference solution against every test, the starter (must compile),
// and every predict-output drill (its stated answer must be what the program prints).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import * as clang from '@yowasp/clang';
import type { BuiltLesson, BuiltProblem } from '../../src/content/schema.ts';
import type { Language } from '../../src/content/language.ts';
import { buildCppHarness, HARNESS_VERSION } from '../../src/runner/harness/cppHarness.ts';
import { encodeTestInput, parseHarnessOutput, resultsEqual, resultType } from '../../src/runner/harness/protocol.ts';
import { buildPythonHarness, PY_HARNESS_VERSION } from '../../src/runner/harness/pyHarness.ts';
import { PY_SUPPORT_VERSION } from '../../src/runner/python/support.ts';
import { COMPILE_FLAGS, compileCpp, execWasm } from './cppNode.ts';
import { runPython } from './pyNode.ts';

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

/** Grades harness output against every test; null when all pass, else the failure lines. */
function gradeAll(p: BuiltProblem, stdout: string, status: string, stderr: string): string[] {
  const outType = resultType({ signature: p.signature, output: p.compare.output });
  const outputs = parseHarnessOutput(stdout);
  const failures: string[] = [];
  p.tests.forEach((t, i) => {
    const label = `test ${i}${t.name ? ` (${t.name})` : ''}${t.hidden ? ' [hidden]' : ''}`;
    const got = outputs[i];
    if (!got || got.result === undefined) {
      failures.push(`${label}: no result (${status}${stderr ? `: ${stderr.trim().split('\n').pop()}` : ''})`);
    } else if (!resultsEqual(outType, t.expected, got.result, p.compare.mode)) {
      failures.push(`${label}: args ${fmt(t.args)}\n    expected ${fmt(t.expected)}\n    got      ${fmt(got.result)}`);
    }
  });
  return failures;
}

export async function checkProblem(root: string, lessonId: string, p: BuiltProblem): Promise<CheckResult[]> {
  const results: CheckResult[] = [];
  if (p.solution.cpp !== undefined && p.starter.cpp !== undefined)
    results.push(...(await checkCppProblem(root, lessonId, p, p.solution.cpp, p.starter.cpp)));
  if (p.solution.python !== undefined && p.starter.python !== undefined)
    results.push(...(await checkPythonProblem(lessonId, p, p.solution.python, p.starter.python)));
  return results;
}

async function checkCppProblem(
  root: string,
  lessonId: string,
  p: BuiltProblem,
  solution: string,
  starter: string,
): Promise<CheckResult[]> {
  const opts = { signature: p.signature, output: p.compare.output };
  const results: CheckResult[] = [];
  {
    const item = `${lessonId}/problem solution`;
    const compiled = await compileCpp(root, buildCppHarness(solution, opts));
    if (!compiled.ok) {
      results.push({ item, ok: false, message: 'solution does not compile', details: clip(compiled.diagnostics) });
    } else {
      const timeout = Math.min(30_000, p.timeLimitMs * Math.max(1, p.tests.length));
      const run = await execWasm(compiled.wasm, encodeTestInput(p.tests), timeout);
      const failures = gradeAll(p, run.stdout, run.status, run.stderr);
      results.push(
        failures.length
          ? {
              item,
              ok: false,
              message: `solution fails ${failures.length} of ${p.tests.length} tests`,
              details: clip(failures.join('\n')),
            }
          : { item, ok: true, message: `solution passes all ${p.tests.length} tests (${run.ms.toFixed(0)} ms)` },
      );
    }
  }
  {
    const item = `${lessonId}/problem starter`;
    const compiled = await compileCpp(root, buildCppHarness(starter, opts));
    results.push(
      compiled.ok
        ? { item, ok: true, message: 'starter compiles' }
        : { item, ok: false, message: 'starter does not compile', details: clip(compiled.diagnostics) },
    );
  }
  return results;
}

/**
 * The Python reference must pass every test with each test inside the C++ time limit (a third of the Python one),
 * leaving learners' slower solutions room. The starter must run (it may return None and fail the tests).
 */
async function checkPythonProblem(
  lessonId: string,
  p: BuiltProblem,
  solution: string,
  starter: string,
): Promise<CheckResult[]> {
  const opts = { signature: p.signature, output: p.compare.output, pyFunction: p.python?.function };
  const limit = p.python?.timeLimitMs ?? p.timeLimitMs;
  const results: CheckResult[] = [];
  {
    const item = `${lessonId}/problem solution.py`;
    const run = await runPython(
      buildPythonHarness(solution, opts),
      encodeTestInput(p.tests),
      Math.min(120_000, limit * Math.max(1, p.tests.length)),
    );
    if (run.status === 'compile_error')
      results.push({ item, ok: false, message: 'solution has a syntax error', details: clip(run.diagnostics) });
    else {
      const failures = gradeAll(p, run.stdout, run.status, run.stderr);
      const slow = run.testMs.flatMap((ms, i) => (ms > p.timeLimitMs ? [`test ${i}: ${ms.toFixed(0)} ms`] : []));
      if (failures.length)
        results.push({
          item,
          ok: false,
          message: `solution fails ${failures.length} of ${p.tests.length} tests`,
          details: clip(failures.join('\n')),
        });
      else if (slow.length)
        results.push({
          item,
          ok: false,
          message: `solution is too slow: ${slow.length} test(s) over ${p.timeLimitMs} ms (a third of the Python limit)`,
          details: clip(slow.join('\n')),
        });
      else {
        const worst = Math.max(0, ...run.testMs.filter((x) => x !== undefined));
        results.push({
          item,
          ok: true,
          message: `solution passes all ${p.tests.length} tests (${run.ms.toFixed(0)} ms, slowest test ${worst.toFixed(0)} ms)`,
        });
      }
    }
  }
  {
    const item = `${lessonId}/problem starter.py`;
    const first = p.tests.filter((t) => !t.hidden).slice(0, 1);
    const run = await runPython(buildPythonHarness(starter, opts), encodeTestInput(first), 20_000);
    results.push(
      run.status === 'compile_error'
        ? { item, ok: false, message: 'starter does not run', details: clip(run.diagnostics) }
        : { item, ok: true, message: 'starter runs' },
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

export async function checkPredictOutput(
  root: string,
  id: string,
  code: string,
  answer: string,
  language: Language = 'cpp',
): Promise<CheckResult> {
  if (language === 'python') {
    const run = await runPython(code, '', 10_000);
    if (run.status === 'compile_error')
      return { item: id, ok: false, message: 'code has a syntax error', details: clip(run.diagnostics) };
    if (run.status !== 'ok')
      return { item: id, ok: false, message: `program ended with ${run.status}`, details: clip(run.stderr) };
    return compareOutput(id, run.stdout, answer);
  }
  const compiled = await compileCpp(root, code);
  if (!compiled.ok)
    return { item: id, ok: false, message: 'code does not compile', details: clip(compiled.diagnostics) };
  const run = await execWasm(compiled.wasm, '', 5000);
  if (run.status !== 'ok')
    return { item: id, ok: false, message: `program ended with ${run.status}`, details: clip(run.stderr) };
  return compareOutput(id, run.stdout, answer);
}

function compareOutput(id: string, stdout: string, answer: string): CheckResult {
  if (normalizeOutput(stdout) !== normalizeOutput(answer))
    return {
      item: id,
      ok: false,
      message: 'stated answer differs from the real output',
      details: `answer: ${fmt(answer)}\nactual: ${fmt(stdout)}`,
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
  createHash('sha256')
    .update(
      JSON.stringify({ value, HARNESS_VERSION, clangVersion, COMPILE_FLAGS, PY_HARNESS_VERSION, PY_SUPPORT_VERSION }),
    )
    .digest('hex');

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
    // One job per language, so adding the Python files doesn't re-run the C++ checks.
    const { starter, solution, python, ...common } = lesson.problem;
    for (const lang of ['cpp', 'python'] as const) {
      if (solution[lang] === undefined || starter[lang] === undefined) continue;
      const only: BuiltProblem = {
        ...common,
        starter: { [lang]: starter[lang] },
        solution: { [lang]: solution[lang] },
        ...(lang === 'python' ? { python } : {}),
      };
      const suffix = lang === 'python' ? '.py' : '';
      jobs.push({
        key: keyOf({ problem: only, lang }),
        items: [`${lesson.id}/problem solution${suffix}`, `${lesson.id}/problem starter${suffix}`],
        run: () => checkProblem(root, lesson.id, only),
      });
    }
  }
  const drills = [...lesson.drills, ...(lesson.variants?.python?.drills ?? [])];
  drills.forEach((d, i) => {
    if (d.type !== 'predict-output') return;
    const item = i >= lesson.drills.length ? `${d.id} (python)` : d.id;
    jobs.push({
      key: keyOf({ code: d.code, answer: d.answer, language: d.language }),
      items: [item],
      run: async () => [await checkPredictOutput(root, item, d.code, d.answer, d.language)],
    });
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
