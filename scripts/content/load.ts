// Reads and validates content sources: the syllabus and lesson folders (approved or draft).
// Pure Node + zod; shared by the build script, the solution checker, the generator and the review server.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse as parseYaml, YAMLParseError } from 'yaml';
import type { z } from 'zod';
import { checkValue, parseCppType } from '../../src/content/cppTypes.ts';
import {
  LANGUAGE_LABEL,
  LANGUAGES,
  PYTHON_VARIANT_FILES,
  pythonSignature,
  pythonTimeLimit,
  type Language,
} from '../../src/content/language.ts';
import {
  cardSchema,
  CONTENT_SCHEMA_VERSION,
  drillSchema,
  NotesFrontmatter,
  ProblemMeta,
  ProblemTests,
  PythonProblemMeta,
  Syllabus,
  type BuiltLesson,
  type BuiltProblem,
  type Card,
  type Drill,
  type LessonVariant,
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

/** A YAML flow value (`[1, 'a', [true]]`, possibly spread over lines) as JSON text, or null if it isn't plain data. */
function flowToJson(text: string): string | null {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "'") {
      let s = '';
      for (i++; i < text.length; i++) {
        if (text[i] === "'") {
          if (text[i + 1] === "'") {
            s += "'";
            i++;
          } else break;
        } else s += text[i];
      }
      if (i >= text.length) return null;
      out += JSON.stringify(s);
    } else if (c === '"') {
      const start = i;
      for (i++; i < text.length && text[i] !== '"'; i++) if (text[i] === '\\') i++;
      if (i >= text.length) return null;
      out += text.slice(start, i + 1);
    } else if (c === '#' || c === '&' || c === '*' || c === '!' || c === '{' || c === '}' || c === '|' || c === '>')
      return null;
    else out += c;
  }
  return out.replace(/,(\s*\])/g, '$1');
}

/**
 * Fast path for tests.yaml, whose big flow sequences make the general YAML parser slow: a list of entries with
 * one-line `name`/`hidden`/`explanation` and JSON-like `args`/`expected` (possibly spread over several lines).
 * Returns null for anything else, and the caller falls back to the full parser.
 */
export function parseTestsFast(text: string): unknown[] | null {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const tests: Record<string, unknown>[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const m = /^(- |  )([a-z]+):(?: (.*))?$/.exec(line);
    if (!m) return null;
    if (m[1] === '- ') tests.push({});
    else if (!tests.length) return null;
    const key = m[2];
    let value = m[3] ?? '';
    // Continuation lines are indented deeper than the key.
    while (i + 1 < lines.length && /^ {3,}\S/.test(lines[i + 1])) value += '\n' + lines[++i];
    i++;
    const v = value.trim();
    const entry = tests[tests.length - 1];
    if (key in entry) return null;
    if (key === 'args' || key === 'expected') {
      const json = flowToJson(v);
      if (json === null) return null;
      try {
        entry[key] = JSON.parse(json);
      } catch {
        return null;
      }
    } else if (key === 'hidden') {
      if (v !== 'true' && v !== 'false') return null;
      entry[key] = v === 'true';
    } else if (key === 'name' || key === 'explanation') {
      if (!v || value.includes('\n')) return null;
      if (v.startsWith("'") || v.startsWith('"')) {
        const json = flowToJson(v);
        if (json === null) return null;
        try {
          entry[key] = JSON.parse(json);
        } catch {
          return null;
        }
      } else if (/^[>|&*!%@`{[\-?:]/.test(v) || /: |\s#|:$/.test(v)) return null;
      else if (/^(true|false|null|~|-?\.?\d[\d_.eE+-]*)$/i.test(v)) return null;
      else entry[key] = v;
    } else return null;
  }
  return tests.length ? tests : null;
}

function readYaml(paths: ContentPaths, file: string, issues: Issue[]): unknown {
  try {
    if (file.endsWith('tests.yaml')) {
      const fast = parseTestsFast(readFileSync(file, 'utf8'));
      if (fast) return fast;
    }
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
  /**
   * Files here take the place of the same files in `dir` (an overlay draft: Python variant files for an approved
   * lesson, say). Issues name the file where it was found.
   */
  overlayDir?: string;
  place: LessonPlace;
  /** Lessons that links may point at. */
  knownLessons: ReadonlySet<string>;
}

export interface LoadedLesson {
  lesson: BuiltLesson | null;
  issues: Issue[];
}

const readText = (file: string) => readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

export { PYTHON_VARIANT_FILES };

/** Resolves a lesson file, preferring the overlay. */
function lessonFiles(paths: ContentPaths, dir: string, overlayDir?: string) {
  const f = (name: string) => {
    const over = overlayDir && join(overlayDir, name);
    return over && existsSync(over) ? over : join(dir, name);
  };
  return { f, r: (name: string) => rel(paths, f(name)), has: (name: string) => existsSync(f(name)) };
}

/** Reads notes.md-style Markdown with an `id`/`version` frontmatter block. */
function readNotes(
  paths: ContentPaths,
  file: string,
  id: string,
  knownLessons: ReadonlySet<string>,
  issues: Issue[],
): { body: string; version: number } | null {
  const where = rel(paths, file);
  let split: ReturnType<typeof splitFrontmatter> = null;
  try {
    split = splitFrontmatter(readText(file));
  } catch (e) {
    issues.push({ file: where, message: `invalid frontmatter YAML: ${(e as Error).message.split('\n')[0]}` });
    return null;
  }
  if (!split) {
    issues.push({ file: where, message: 'needs a --- frontmatter block (id, version)' });
    return null;
  }
  let version = 1;
  const fm = NotesFrontmatter.safeParse(split.data);
  if (!fm.success) issues.push(...zodIssues(where, fm.error));
  else {
    version = fm.data.version;
    if (fm.data.id !== id)
      issues.push({ file: where, message: `id "${fm.data.id}" does not match the lesson id "${id}"` });
  }
  const body = split.body.trim() + '\n';
  if (!split.body.trim()) issues.push({ file: where, message: 'notes are empty' });
  checkLinks(body, where, knownLessons, issues);
  return { body, version };
}

/** Loads one lesson folder into its built form, collecting every problem found rather than stopping at the first. */
export function loadLessonDir({ paths, dir, overlayDir, place, knownLessons }: LoadLessonOptions): LoadedLesson {
  const issues: Issue[] = [];
  const id = place.lesson.id;
  const language = place.lesson.language;
  const { f, r, has } = lessonFiles(paths, dir, overlayDir);

  // notes.md
  let notes = '';
  let version = 1;
  if (!has('notes.md')) issues.push({ file: r('notes.md'), message: 'missing' });
  else {
    const n = readNotes(paths, f('notes.md'), id, knownLessons, issues);
    if (n) ({ body: notes, version } = n);
  }

  // drills.yaml and cards.yaml (and their Python variants)
  const listFile = <T>(name: string, schema: z.ZodType<T>, what: string, required = true): T[] => {
    if (!has(name)) {
      if (required) issues.push({ file: r(name), message: 'missing' });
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
  const base = language ?? 'cpp';
  const drills = listFile('drills.yaml', drillSchema(base), 'drills');
  const cards = listFile('cards.yaml', cardSchema(base), 'cards');

  const checkDrill = (d: Drill, file: string) => {
    if ((d.type === 'mcq' || d.type === 'complexity-pick') && d.answer >= d.choices.length)
      issues.push({ file, message: `${d.id}: answer ${d.answer} is out of range` });
    if ((d.type === 'mcq' || d.type === 'complexity-pick') && new Set(d.choices).size !== d.choices.length)
      issues.push({ file, message: `${d.id}: choices must be distinct` });
    if (d.type === 'fill-blank') {
      const count = d.text.split('___').length - 1;
      if (count !== d.blanks.length)
        issues.push({ file, message: `${d.id}: text has ${count} ___ blank(s) but ${d.blanks.length} answer list(s)` });
    }
    for (const t of drillText(d)) checkLinks(t, file, knownLessons, issues);
  };
  const childIds = new Set<string>();
  const checkChildId = (childId: string, file: string) => {
    if (!childId.startsWith(`${id}:`)) issues.push({ file, message: `${childId}: id must start with "${id}:"` });
    if (childIds.has(childId)) issues.push({ file, message: `${childId}: duplicate id` });
    childIds.add(childId);
  };
  for (const d of drills) {
    checkChildId(d.id, r('drills.yaml'));
    checkDrill(d, r('drills.yaml'));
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

  // Python variant: overrides by id, so a card keeps one schedule whichever language it is shown in.
  let variant: LessonVariant | undefined;
  // A Python lesson's own problem files share names with the variant files; they aren't variants there.
  const ownFiles: readonly string[] =
    language === 'python' ? ['problem/starter.py', 'problem/solution.py', 'problem/python.yaml'] : [];
  const variantFiles = PYTHON_VARIANT_FILES.filter((name) => has(name) && !ownFiles.includes(name));
  if (language && variantFiles.length) {
    for (const name of variantFiles)
      issues.push({
        file: r(name),
        message: `a ${language} lesson has no variants (language is set in syllabus.yaml)`,
      });
  } else if (variantFiles.length) {
    variant = {};
    if (place.lesson.pythonTitle) variant.title = place.lesson.pythonTitle;
    if (has('notes.python.md')) {
      const n = readNotes(paths, f('notes.python.md'), id, knownLessons, issues);
      if (n) variant.notes = n.body;
    }
    const overrides = <T extends { id: string }>(name: string, items: T[], baseIds: Set<string>, what: string) => {
      const seen = new Set<string>();
      for (const item of items) {
        if (!baseIds.has(item.id))
          issues.push({ file: r(name), message: `${item.id}: no ${what} with this id in the base lesson to replace` });
        if (seen.has(item.id)) issues.push({ file: r(name), message: `${item.id}: duplicate id` });
        seen.add(item.id);
      }
    };
    const pyDrills = listFile('drills.python.yaml', drillSchema('python'), 'drills', false);
    overrides('drills.python.yaml', pyDrills, new Set(drills.map((d) => d.id)), 'drill');
    for (const d of pyDrills) checkDrill(d, r('drills.python.yaml'));
    const pyCards = listFile('cards.python.yaml', cardSchema('python'), 'cards', false);
    overrides('cards.python.yaml', pyCards, new Set(cards.map((c) => c.id)), 'card');
    for (const c of pyCards) for (const t of cardText(c)) checkLinks(t, r('cards.python.yaml'), knownLessons, issues);
    if (pyDrills.length) variant.drills = pyDrills;
    if (pyCards.length) variant.cards = pyCards;
  }
  if (place.lesson.pythonTitle && language)
    issues.push({
      file: 'content/syllabus.yaml',
      message: `lesson ${id}: pythonTitle is for lessons without a language`,
    });

  // problem/
  let problem: BuiltProblem | undefined;
  const hasProblemDir = has('problem');
  if (place.lesson.kind === 'coding' && !hasProblemDir)
    issues.push({ file: r('problem'), message: 'coding lessons need a problem/ folder' });
  if (place.lesson.kind !== 'coding' && hasProblemDir)
    issues.push({
      file: r('problem'),
      message: `${place.lesson.kind} lessons must not have a problem (kind is set in syllabus.yaml)`,
    });
  if (place.lesson.kind === 'coding' && hasProblemDir)
    problem = loadProblem(paths, (name) => f(`problem/${name}`), language, knownLessons, issues);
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
      ...(language ? { language } : {}),
      version,
      trackId: place.track.id,
      unitId: place.unit.id,
      notes,
      drills,
      cards,
      ...(problem ? { problem } : {}),
      ...(variant && Object.keys(variant).length ? { variants: { python: variant } } : {}),
    },
    issues,
  };
}

const PROBLEM_FILES = ['problem.yaml', 'statement.md', 'editorial.md', 'tests.yaml'];
/** The code files each language's problem needs. */
const CODE_FILES: Record<Language, [starter: string, solution: string]> = {
  cpp: ['starter.cpp', 'solution.cpp'],
  python: ['starter.py', 'solution.py'],
};

function loadProblem(
  paths: ContentPaths,
  f: (name: string) => string,
  lessonLanguage: Language | undefined,
  knownLessons: ReadonlySet<string>,
  issues: Issue[],
): BuiltProblem | undefined {
  const r = (name: string) => rel(paths, f(name));
  const before = issues.length;
  for (const name of PROBLEM_FILES) if (!existsSync(f(name))) issues.push({ file: r(name), message: 'missing' });

  // Which languages the problem comes in: a language lesson's own; otherwise C++, plus Python when its files exist.
  const languages: Language[] = [];
  for (const lang of LANGUAGES) {
    const [starter, solution] = CODE_FILES[lang];
    const present = [starter, solution].filter((n) => existsSync(f(n)));
    const wanted = lessonLanguage ? lang === lessonLanguage : lang === 'cpp' || present.length > 0;
    if (wanted) {
      for (const n of [starter, solution])
        if (!existsSync(f(n)))
          issues.push({ file: r(n), message: present.length ? `missing (${present[0]} exists)` : 'missing' });
      languages.push(lang);
    } else
      for (const n of present)
        issues.push({
          file: r(n),
          message: `a ${lessonLanguage} lesson's problem has no ${LANGUAGE_LABEL[lang]} code`,
        });
  }
  if (issues.length > before) return undefined;

  const metaRaw = readYaml(paths, f('problem.yaml'), issues);
  const meta = metaRaw === undefined ? null : ProblemMeta.safeParse(metaRaw);
  if (meta && !meta.success) issues.push(...zodIssues(r('problem.yaml'), meta.error));
  const testsRaw = readYaml(paths, f('tests.yaml'), issues);
  const tests = testsRaw === undefined ? null : ProblemTests.safeParse(testsRaw);
  if (tests && !tests.success) issues.push(...zodIssues(r('tests.yaml'), tests.error));
  if (!meta?.success || !tests?.success) return undefined;

  const { origin: _origin, ...m } = meta.data;
  let pyMeta: z.infer<typeof PythonProblemMeta> | undefined;
  if (existsSync(f('python.yaml'))) {
    const raw = readYaml(paths, f('python.yaml'), issues);
    const parsed = raw === undefined ? null : PythonProblemMeta.safeParse(raw ?? {});
    if (parsed && !parsed.success) issues.push(...zodIssues(r('python.yaml'), parsed.error));
    else if (parsed) pyMeta = parsed.data;
  }
  const sig = m.signature;
  const names = sig.params.map((p) => p.name);
  if (new Set(names).size !== names.length)
    issues.push({ file: r('problem.yaml'), message: 'signature.params: names must be distinct' });
  if (sig.returns === 'void' && !names.includes(m.compare.output ?? ''))
    issues.push({ file: r('problem.yaml'), message: 'returns: void needs compare.output set to a parameter name' });
  if (sig.returns !== 'void' && m.compare.output)
    issues.push({ file: r('problem.yaml'), message: 'compare.output is only for returns: void' });
  if (pyMeta && !languages.includes('python'))
    issues.push({ file: r('python.yaml'), message: 'needs the Python files (starter.py, solution.py)' });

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

  const markdown = (name: string) => {
    if (!existsSync(f(name))) return undefined;
    const text = readText(f(name)).trim() + '\n';
    checkLinks(text, r(name), knownLessons, issues);
    return text;
  };
  const statement = markdown('statement.md')!;
  const editorial = markdown('editorial.md')!;
  for (const h of [...m.hints, ...(pyMeta?.hints ?? [])]) checkLinks(h, r('problem.yaml'), knownLessons, issues);

  const py = pythonSignature(sig, pyMeta?.function);
  const starter: BuiltProblem['starter'] = {};
  const solution: BuiltProblem['solution'] = {};
  for (const lang of languages) {
    const [starterFile, solutionFile] = CODE_FILES[lang];
    starter[lang] = readText(f(starterFile));
    solution[lang] = readText(f(solutionFile));
    for (const name of [starterFile, solutionFile]) {
      const src = readText(f(name));
      if (lang === 'cpp') {
        if (!new RegExp(`\\b${sig.function}\\s*\\(`).test(src))
          issues.push({ file: r(name), message: `does not define ${sig.function}(...)` });
        if (/\bint\s+main\s*\(/.test(src))
          issues.push({ file: r(name), message: 'must not define main(); the test harness provides it' });
      } else if (!new RegExp(`^def\\s+${py.function}\\s*\\(`, 'm').test(src))
        issues.push({
          file: r(name),
          message: `does not define ${py.function}(...) at the top level${pyMeta?.function ? '' : ' (the C++ name in snake_case; set function in problem/python.yaml to change it)'}`,
        });
    }
  }

  const statementPy = markdown('statement.python.md');
  const editorialPy = markdown('editorial.python.md');
  if ((statementPy || editorialPy) && !languages.includes('python'))
    issues.push({
      file: r('statement.python.md'),
      message: 'Python statement/editorial need starter.py and solution.py',
    });

  return {
    ...m,
    statement,
    editorial,
    starter,
    solution,
    tests: tests.data,
    ...(languages.includes('python')
      ? {
          python: {
            function: py.function,
            timeLimitMs: pythonTimeLimit(m.timeLimitMs, pyMeta?.timeLimitMs),
            ...(statementPy ? { statement: statementPy } : {}),
            ...(editorialPy ? { editorial: editorialPy } : {}),
            ...(pyMeta?.hints ? { hints: pyMeta.hints } : {}),
          },
        }
      : {}),
  };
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
