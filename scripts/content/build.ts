// Builds content/ into public/content/: curriculum.json (the outline the sidebar needs) and one JSON file per
// lesson. Also keeps content/ids.lock.json, the list of every shipped id that user progress may point at.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import {
  CONTENT_SCHEMA_VERSION,
  type BuiltLesson,
  type CurriculumIndex,
  type LessonIndexEntry,
} from '../../src/content/schema.ts';
import {
  approvedDirFor,
  findLessonDirs,
  loadLessonDir,
  loadSyllabus,
  relPath,
  type ContentPaths,
  type Issue,
  type LessonPlace,
} from './load.ts';

export interface IdsLock {
  lessons: string[];
  problems: string[];
  cards: string[];
  /** Shipped ids that were removed on purpose. They may never be reused. */
  retired: string[];
}

const EMPTY_LOCK: IdsLock = { lessons: [], problems: [], cards: [], retired: [] };

export interface BuildResult {
  index: CurriculumIndex | null;
  lessons: BuiltLesson[];
  issues: Issue[];
  /** The lock as it should be after this build (new ids added). */
  lock: IdsLock;
  lockChanged: boolean;
}

export function lockPath(paths: ContentPaths) {
  return join(paths.content, 'ids.lock.json');
}

export function readLock(paths: ContentPaths): IdsLock {
  const file = lockPath(paths);
  if (!existsSync(file)) return structuredClone(EMPTY_LOCK);
  return { ...EMPTY_LOCK, ...(JSON.parse(readFileSync(file, 'utf8')) as Partial<IdsLock>) };
}

/** The ids of approved lessons, without loading them. Links may point at these. */
export function approvedLessonIds(paths: ContentPaths): Set<string> {
  return new Set(findLessonDirs(paths).map((d) => basename(d)));
}

/** Validates every approved lesson and assembles the output. Does not write anything. */
export function buildContent(paths: ContentPaths): BuildResult {
  const { syllabus, places, issues } = loadSyllabus(paths);
  const lock = readLock(paths);
  if (!syllabus) return { index: null, lessons: [], issues, lock, lockChanged: false };

  const dirs = findLessonDirs(paths);
  const known = new Set(dirs.map((d) => basename(d)));
  const byId = new Map<string, BuiltLesson>();

  for (const dir of dirs) {
    const id = basename(dir);
    const place: LessonPlace | undefined = places.get(id);
    const where = relPath(paths, dir);
    if (!place) {
      issues.push({ file: where, message: `lesson "${id}" is not in syllabus.yaml` });
      continue;
    }
    const expected = approvedDirFor(paths, place);
    if (relative(expected, dir) !== '') {
      issues.push({ file: where, message: `should be at ${relPath(paths, expected)} (its place in syllabus.yaml)` });
      continue;
    }
    const loaded = loadLessonDir({ paths, dir, place, knownLessons: known });
    issues.push(...loaded.issues);
    if (loaded.lesson) byId.set(id, loaded.lesson);
  }

  // Global uniqueness: problem ids must not clash with each other or with syllabus ids.
  const syllabusIds = new Set<string>();
  for (const t of syllabus.tracks) {
    syllabusIds.add(t.id);
    for (const u of t.units) {
      syllabusIds.add(u.id);
      for (const l of u.lessons) syllabusIds.add(l.id);
    }
  }
  const problemOwner = new Map<string, string>();
  for (const lesson of byId.values()) {
    const pid = lesson.problem?.id;
    if (!pid) continue;
    const file = `${relPath(paths, approvedDirFor(paths, places.get(lesson.id)!))}/problem/problem.yaml`;
    if (syllabusIds.has(pid)) issues.push({ file, message: `problem id "${pid}" clashes with a syllabus id` });
    const other = problemOwner.get(pid);
    if (other) issues.push({ file, message: `problem id "${pid}" is also used by lesson ${other}` });
    problemOwner.set(pid, lesson.id);
  }

  // Ids lock: every shipped id must still exist unless retired; retired ids can't come back.
  const lessons = [...byId.values()];
  const current = {
    lessons: lessons.map((l) => l.id),
    problems: lessons.flatMap((l) => (l.problem ? [l.problem.id] : [])),
    cards: lessons.flatMap((l) => l.cards.map((c) => c.id)),
  };
  const retired = new Set(lock.retired);
  const lockFile = relPath(paths, lockPath(paths));
  for (const kind of ['lessons', 'problems', 'cards'] as const) {
    const now = new Set(current[kind]);
    for (const id of lock[kind])
      if (!now.has(id) && !retired.has(id) && !hasErrorsFor(issues, id))
        issues.push({
          file: lockFile,
          message: `shipped ${kind.slice(0, -1)} "${id}" is gone. Restore it, or move it to "retired" if removing it on purpose (user progress for it is then dropped)`,
        });
    for (const id of current[kind])
      if (retired.has(id)) issues.push({ file: lockFile, message: `"${id}" was retired and can't be reused` });
  }
  const next: IdsLock = {
    lessons: union(lock.lessons, current.lessons),
    problems: union(lock.problems, current.problems),
    cards: union(lock.cards, current.cards),
    retired: [...lock.retired].sort(),
  };
  const lockChanged = JSON.stringify(next) !== JSON.stringify(normalize(lock));

  const index: CurriculumIndex = {
    schemaVersion: CONTENT_SCHEMA_VERSION,
    tracks: syllabus.tracks
      .map((t) => ({
        id: t.id,
        title: t.title,
        description: t.description,
        units: t.units
          .map((u) => ({
            id: u.id,
            title: u.title,
            ...(u.pythonTitle ? { pythonTitle: u.pythonTitle } : {}),
            lessons: u.lessons.flatMap((l): LessonIndexEntry[] => {
              const built = byId.get(l.id);
              if (!built) return [];
              return [
                {
                  id: l.id,
                  title: l.title,
                  ...(l.pythonTitle ? { pythonTitle: l.pythonTitle } : {}),
                  kind: l.kind,
                  ...(l.language ? { language: l.language } : {}),
                  hasPython: l.language === 'python' || !!built.variants?.python?.notes,
                  hasProblem: !!built.problem,
                  drillCount: built.drills.length,
                  cardCount: built.cards.length,
                },
              ];
            }),
          }))
          .filter((u) => u.lessons.length > 0),
      }))
      .filter((t) => t.units.length > 0),
  };

  return { index, lessons, issues, lock: next, lockChanged };
}

/** A lesson that failed to load has issues already; don't also report its ids as missing. */
function hasErrorsFor(issues: Issue[], id: string): boolean {
  const lessonId = id.split(':')[0];
  return issues.some((i) => i.file.split('/').includes(lessonId));
}

const union = (a: string[], b: string[]) => [...new Set([...a, ...b])].sort();
const normalize = (l: IdsLock): IdsLock => ({
  lessons: [...l.lessons].sort(),
  problems: [...l.problems].sort(),
  cards: [...l.cards].sort(),
  retired: [...l.retired].sort(),
});

export function writeLock(paths: ContentPaths, lock: IdsLock) {
  writeFileSync(lockPath(paths), JSON.stringify(lock, null, 2) + '\n');
}

/** Writes public/content/, replacing what was there. */
export function writeOutput(outDir: string, result: Pick<BuildResult, 'index' | 'lessons'>) {
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(join(outDir, 'lessons'), { recursive: true });
  writeFileSync(join(outDir, 'curriculum.json'), JSON.stringify(result.index));
  for (const lesson of result.lessons)
    writeFileSync(join(outDir, 'lessons', `${lesson.id}.json`), JSON.stringify(lesson));
}

export function formatIssues(issues: Issue[]): string {
  return issues.map((i) => `  ${i.file}: ${i.message}`).join('\n');
}
