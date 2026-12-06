// Reads and validates content sources: the syllabus and lesson folders (approved or draft).
// Pure Node + zod; shared by the build script, the solution checker, the generator and the review server.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse as parseYaml, YAMLParseError } from 'yaml';
import type { z } from 'zod';
import { checkValue, parseCppType } from '../../src/content/cppTypes.ts';
import {
  Card,
  CONTENT_SCHEMA_VERSION,
  Drill,
  NotesFrontmatter,
  ProblemMeta,
  ProblemTests,
  Syllabus,
  type BuiltLesson,
  type BuiltProblem,
  type SyllabusLesson,
} from '../../src/content/schema.ts';
import { resultType } from '../../src/runner/harness/cppHarness.ts';

export interface Issue {
  /** Path relative to the repo root, using forward slashes. */
  file: string;
  message: string;
}

export const MIN_VISIBLE_TESTS = 2;
export const MIN_HIDDEN_TESTS = 3;

export interface ContentPaths {
  /** Repo root (paths in issues are relative to it). */
  root: string;
  /** content/ */
  content: string;
  /** content/_drafts/ */
  drafts: string;
}

/** `contentDir` defaults to KEO_CONTENT_DIR or `content` (the e2e tests point it at a fixture). */
export function contentPaths(root: string, contentDir = process.env.KEO_CONTENT_DIR || 'content'): ContentPaths {
  const content = join(root, contentDir);
  return { root, content, drafts: join(content, '_drafts') };
}

export interface LessonPlace {
  track: { id: string; title: string; description: string };
  unit: { id: string; title: string };
  lesson: SyllabusLesson;
}

const rel = (paths: ContentPaths, file: string) => relative(paths.root, file).replaceAll('\\', '/');

function zodIssues(file: string, error: z.ZodError): Issue[] {
  return error.issues.map((i) => ({
    file,
    message: `${i.path.length ? i.path.join('.') + ': ' : ''}${i.message}`,
  }));
}

function readYaml(paths: ContentPaths, file: string, issues: Issue[]): unknown {
  try {
    return parseYaml(readFileSync(file, 'utf8'));
  } catch (e) {
    const where = e instanceof YAMLParseError && e.linePos ? ` (line ${e.linePos[0].line})` : '';
    issues.push({ file: rel(paths, file), message: `invalid YAML${where}: ${(e as Error).message.split('\n')[0]}` });
    return undefined;
  }
}

/** Splits `---\nyaml\n---\nbody`. */
export function splitFrontmatter(text: string): { data: unknown; body: string } | null {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!m) return null;
  return { data: parseYaml(m[1]), body: text.slice(m[0].length) };
}

// ---------------------------------------------------------------------------------------------------------------

export interface LoadedSyllabus {
  syllabus: Syllabus | null;
  /** Lesson id → where it sits in the syllabus. */
  places: Map<string, LessonPlace>;
  issues: Issue[];
}

export function loadSyllabus(paths: ContentPaths): LoadedSyllabus {
  const file = join(paths.content, 'syllabus.yaml');
  const issues: Issue[] = [];
  const places = new Map<string, LessonPlace>();
  if (!existsSync(file)) return { syllabus: null, places, issues: [{ file: rel(paths, file), message: 'missing' }] };
  const raw = readYaml(paths, file, issues);
  if (raw === undefined) return { syllabus: null, places, issues };
  const parsed = Syllabus.safeParse(raw);
  if (!parsed.success) return { syllabus: null, places, issues: zodIssues(rel(paths, file), parsed.error) };

  const seen = new Map<string, string>();
  const claim = (id: string, what: string) => {
    const prev = seen.get(id);
    if (prev) issues.push({ file: rel(paths, file), message: `id "${id}" is used by both ${prev} and ${what}` });
    else seen.set(id, what);
  };
  for (const track of parsed.data.tracks) {
    claim(track.id, `track ${track.id}`);
    for (const unit of track.units) {
      claim(unit.id, `unit ${unit.id}`);
      for (const lesson of unit.lessons) {
        claim(lesson.id, `lesson ${lesson.id}`);
        places.set(lesson.id, {
          track: { id: track.id, title: track.title, description: track.description },
          unit: { id: unit.id, title: unit.title },
          lesson,
        });
      }
    }
  }
  for (const [id, place] of places) {
    for (const pre of place.lesson.prerequisites)
      if (!places.has(pre))
        issues.push({ file: rel(paths, file), message: `lesson ${id}: unknown prerequisite "${pre}"` });
    const { kind, difficulty, tags } = place.lesson;
    if (kind !== 'coding' && (difficulty || tags))
      issues.push({ file: rel(paths, file), message: `lesson ${id}: difficulty and tags are for coding lessons` });
  }
  return { syllabus: parsed.data, places, issues };
}

// ---------------------------------------------------------------------------------------------------------------

/** Markdown link targets, e.g. `[x](/lesson/big-o)` → `/lesson/big-o`. */
function linkTargets(markdown: string): string[] {
  return [...markdown.matchAll(/\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)].map((m) => m[1]);
}

/** Checks every link in a Markdown string. Internal links must point at a lesson the app will have. */
function checkLinks(markdown: string, file: string, knownLessons: ReadonlySet<string>, issues: Issue[]) {
  for (const target of linkTargets(markdown)) {
    if (/^(https?:|mailto:|#)/.test(target)) continue;
    const lesson = /^\/lesson\/([a-z0-9-]+)$/.exec(target);
    if (lesson) {
      if (!knownLessons.has(lesson[1]))
        issues.push({ file, message: `broken link: no lesson "${lesson[1]}" (approved lessons only)` });
      continue;
    }
    issues.push({ file, message: `unsupported link "${target}": use https://… or /lesson/<id>` });
  }
}

function drillText(d: Drill): string[] {
  const parts = [d.prompt, d.explanation];
  if (d.type === 'fill-blank') parts.push(d.text);
  return parts;
}

function cardText(c: Card): string[] {
  switch (c.type) {
    case 'basic':
      return [c.front, c.back];
    case 'cloze':
      return [c.text, c.extra ?? ''];
    case 'code-recall':
      return [c.front];
    case 'complexity-recall':
      return [c.front, c.explanation ?? ''];
  }
}

export interface LoadLessonOptions {
  paths: ContentPaths;
  /** The lesson's folder (approved or draft). */
  dir: string;
  place: LessonPlace;
  /** Lessons that links may point at. */
  knownLessons: ReadonlySet<string>;
}

export interface LoadedLesson {
  lesson: BuiltLesson | null;
  issues: Issue[];
}

const readText = (file: string) => readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

/** Loads one lesson folder into its built form, collecting every problem found rather than stopping at the first. */
export function loadLessonDir({ paths, dir, place, knownLessons }: LoadLessonOptions): LoadedLesson {
  const issues: Issue[] = [];
  const id = place.lesson.id;
  const f = (name: string) => join(dir, name);
  const r = (name: string) => rel(paths, f(name));

  // notes.md
  let notes = '';
  let version = 1;
  if (!existsSync(f('notes.md'))) issues.push({ file: r('notes.md'), message: 'missing' });
  else {
    let split: ReturnType<typeof splitFrontmatter> = null;
    try {
      split = splitFrontmatter(readText(f('notes.md')));
    } catch (e) {
      issues.push({ file: r('notes.md'), message: `invalid frontmatter YAML: ${(e as Error).message.split('\n')[0]}` });
    }
    if (!split) {
      if (!issues.length) issues.push({ file: r('notes.md'), message: 'needs a --- frontmatter block (id, version)' });
    } else {
      const fm = NotesFrontmatter.safeParse(split.data);
      if (!fm.success) issues.push(...zodIssues(r('notes.md'), fm.error));
      else {
        version = fm.data.version;
        if (fm.data.id !== id)
          issues.push({ file: r('notes.md'), message: `id "${fm.data.id}" does not match the lesson id "${id}"` });
      }
      notes = split.body.trim() + '\n';
      if (!split.body.trim()) issues.push({ file: r('notes.md'), message: 'notes are empty' });
      checkLinks(notes, r('notes.md'), knownLessons, issues);
    }
  }

  // drills.yaml and cards.yaml
  const listFile = <T>(name: string, schema: z.ZodType<T>, what: string): T[] => {
    if (!existsSync(f(name))) {
      issues.push({ file: r(name), message: 'missing' });
      return [];
    }
    const raw = readYaml(paths, f(name), issues);
    if (raw === undefined) return [];
    if (!Array.isArray(raw) || raw.length === 0) {
      issues.push({ file: r(name), message: `must be a non-empty list of ${what}` });
      return [];
    }
    const items: T[] = [];
    raw.forEach((item, i) => {
      const parsed = schema.safeParse(item);
      if (parsed.success) items.push(parsed.data);
      else
        issues.push(
          ...parsed.error.issues.map((iss) => ({
            file: r(name),
            message: `[${i}]${(item as { id?: string })?.id ? ` ${(item as { id: string }).id}` : ''}: ${
              iss.path.length ? iss.path.join('.') + ': ' : ''
            }${iss.message}`,
          })),
        );
    });
    return items;
  };
  const drills = listFile('drills.yaml', Drill, 'drills');
  const cards = listFile('cards.yaml', Card, 'cards');

  const childIds = new Set<string>();
  const checkChildId = (childId: string, file: string) => {
    if (!childId.startsWith(`${id}:`)) issues.push({ file, message: `${childId}: id must start with "${id}:"` });
    if (childIds.has(childId)) issues.push({ file, message: `${childId}: duplicate id` });
    childIds.add(childId);
  };
  for (const d of drills) {
    checkChildId(d.id, r('drills.yaml'));
    if ((d.type === 'mcq' || d.type === 'complexity-pick') && d.answer >= d.choices.length)
      issues.push({ file: r('drills.yaml'), message: `${d.id}: answer ${d.answer} is out of range` });
    if ((d.type === 'mcq' || d.type === 'complexity-pick') && new Set(d.choices).size !== d.choices.length)
      issues.push({ file: r('drills.yaml'), message: `${d.id}: choices must be distinct` });
    if (d.type === 'fill-blank') {
      const count = d.text.split('___').length - 1;
      if (count !== d.blanks.length)
        issues.push({
          file: r('drills.yaml'),
          message: `${d.id}: text has ${count} ___ blank(s) but ${d.blanks.length} answer list(s)`,
        });
    }
    for (const t of drillText(d)) checkLinks(t, r('drills.yaml'), knownLessons, issues);
  }
  for (const c of cards) {
    checkChildId(c.id, r('cards.yaml'));
    // The app schedules a lesson's problem as the review item `<lesson-id>:problem`.
    if (c.id === `${id}:problem`)
      issues.push({
        file: r('cards.yaml'),
        message: `${c.id}: the slug "problem" is reserved for the lesson's problem`,
      });
    for (const t of cardText(c)) checkLinks(t, r('cards.yaml'), knownLessons, issues);
  }

  // problem/
  let problem: BuiltProblem | undefined;
  const hasProblemDir = existsSync(f('problem'));
  if (place.lesson.kind === 'coding' && !hasProblemDir)
    issues.push({ file: r('problem'), message: 'coding lessons need a problem/ folder' });
  if (place.lesson.kind !== 'coding' && hasProblemDir)
    issues.push({
      file: r('problem'),
      message: `${place.lesson.kind} lessons must not have a problem (kind is set in syllabus.yaml)`,
    });
  if (place.lesson.kind === 'coding' && hasProblemDir) problem = loadProblem(paths, f('problem'), knownLessons, issues);
  if (problem) {
    const { difficulty, tags = [] } = place.lesson;
    if (difficulty && problem.difficulty !== difficulty)
      issues.push({
        file: r('problem/problem.yaml'),
        message: `difficulty is ${problem.difficulty} but syllabus.yaml asks for ${difficulty}`,
      });
    const missing = tags.filter((t) => !problem!.tags.includes(t));
    if (missing.length)
      issues.push({
        file: r('problem/problem.yaml'),
        message: `tags must include ${missing.join(', ')} (syllabus.yaml)`,
      });
  }

  if (issues.length) return { lesson: null, issues };
  return {
    lesson: {
      schemaVersion: CONTENT_SCHEMA_VERSION,
      id,
      title: place.lesson.title,
      kind: place.lesson.kind,
      version,
      trackId: place.track.id,
      unitId: place.unit.id,
      notes,
      drills,
      cards,
      ...(problem ? { problem } : {}),
    },
    issues,
  };
}

const PROBLEM_FILES = ['problem.yaml', 'statement.md', 'starter.cpp', 'solution.cpp', 'editorial.md', 'tests.yaml'];

function loadProblem(
  paths: ContentPaths,
  dir: string,
  knownLessons: ReadonlySet<string>,
  issues: Issue[],
): BuiltProblem | undefined {
  const f = (name: string) => join(dir, name);
  const r = (name: string) => rel(paths, f(name));
  const before = issues.length;
  for (const name of PROBLEM_FILES) if (!existsSync(f(name))) issues.push({ file: r(name), message: 'missing' });
  if (issues.length > before) return undefined;

  const metaRaw = readYaml(paths, f('problem.yaml'), issues);
  const meta = metaRaw === undefined ? null : ProblemMeta.safeParse(metaRaw);
  if (meta && !meta.success) issues.push(...zodIssues(r('problem.yaml'), meta.error));
  const testsRaw = readYaml(paths, f('tests.yaml'), issues);
  const tests = testsRaw === undefined ? null : ProblemTests.safeParse(testsRaw);
  if (tests && !tests.success) issues.push(...zodIssues(r('tests.yaml'), tests.error));
  if (!meta?.success || !tests?.success) return undefined;

  const { origin: _origin, ...m } = meta.data;
  const sig = m.signature;
  const names = sig.params.map((p) => p.name);
  if (new Set(names).size !== names.length)
    issues.push({ file: r('problem.yaml'), message: 'signature.params: names must be distinct' });
  if (sig.returns === 'void' && !names.includes(m.compare.output ?? ''))
    issues.push({ file: r('problem.yaml'), message: 'returns: void needs compare.output set to a parameter name' });
  if (sig.returns !== 'void' && m.compare.output)
    issues.push({ file: r('problem.yaml'), message: 'compare.output is only for returns: void' });

  let outType: ReturnType<typeof resultType> | null = null;
  try {
    outType = resultType({ signature: sig, output: m.compare.output });
  } catch {
    // reported above
  }
  if (outType && m.compare.mode === 'unordered' && outType.kind !== 'vector')
    issues.push({ file: r('problem.yaml'), message: 'compare.mode unordered needs a list result' });

  const paramTypes = sig.params.map((p) => parseCppType(p.type));
  tests.data.forEach((t, i) => {
    const label = `[${i}]${t.name ? ` ${t.name}` : ''}`;
    if (t.args.length !== paramTypes.length) {
      issues.push({
        file: r('tests.yaml'),
        message: `${label}: has ${t.args.length} args, signature has ${paramTypes.length}`,
      });
      return;
    }
    paramTypes.forEach((pt, j) => {
      const err = checkValue(pt, t.args[j], `args[${j}] (${sig.params[j].name})`);
      if (err) issues.push({ file: r('tests.yaml'), message: `${label}: ${err}` });
    });
    if (outType) {
      const err = checkValue(outType, t.expected, 'expected');
      if (err) issues.push({ file: r('tests.yaml'), message: `${label}: ${err}` });
    }
  });
  const visible = tests.data.filter((t) => !t.hidden).length;
  const hidden = tests.data.length - visible;
  if (visible < MIN_VISIBLE_TESTS)
    issues.push({
      file: r('tests.yaml'),
      message: `needs at least ${MIN_VISIBLE_TESTS} visible tests (has ${visible})`,
    });
  if (hidden < MIN_HIDDEN_TESTS)
    issues.push({ file: r('tests.yaml'), message: `needs at least ${MIN_HIDDEN_TESTS} hidden tests (has ${hidden})` });

  const statement = readText(f('statement.md')).trim() + '\n';
  const editorial = readText(f('editorial.md')).trim() + '\n';
  checkLinks(statement, r('statement.md'), knownLessons, issues);
  checkLinks(editorial, r('editorial.md'), knownLessons, issues);
  for (const h of m.hints) checkLinks(h, r('problem.yaml'), knownLessons, issues);
  const starter = readText(f('starter.cpp'));
  const solution = readText(f('solution.cpp'));
  for (const [name, src] of [
    ['starter.cpp', starter],
    ['solution.cpp', solution],
  ] as const) {
    if (!new RegExp(`\\b${sig.function}\\s*\\(`).test(src))
      issues.push({ file: r(name), message: `does not define ${sig.function}(...)` });
    if (/\bint\s+main\s*\(/.test(src))
      issues.push({ file: r(name), message: 'must not define main(); the test harness provides it' });
  }

  return { ...m, statement, editorial, starter: { cpp: starter }, solution: { cpp: solution }, tests: tests.data };
}

// ---------------------------------------------------------------------------------------------------------------

/** Approved lesson folders: content/<track>/<unit>/<lesson>/ (anything with a notes.md, outside _drafts). */
export function findLessonDirs(paths: ContentPaths): string[] {
  const out: string[] = [];
  const walk = (dir: string, depth: number) => {
    for (const name of readdirSync(dir)) {
      if (name.startsWith('_') || name.startsWith('.')) continue;
      const full = join(dir, name);
      if (!statSync(full).isDirectory()) continue;
      if (existsSync(join(full, 'notes.md'))) out.push(full);
      else if (depth < 3) walk(full, depth + 1);
    }
  };
  if (existsSync(paths.content)) walk(paths.content, 1);
  return out.sort();
}

/** Where an approved lesson must live. */
export function approvedDirFor(paths: ContentPaths, place: LessonPlace): string {
  return join(paths.content, place.track.id, place.unit.id, place.lesson.id);
}

export function draftDirFor(paths: ContentPaths, lessonId: string): string {
  return join(paths.drafts, lessonId);
}

export { rel as relPath };
