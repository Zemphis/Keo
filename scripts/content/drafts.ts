// Drafts live in content/_drafts/<lesson-id>/. They are git-ignored and never built into the app until approved.
// - A full draft has the same files as an approved lesson (notes.md and the rest). Approving moves it to
//   content/<track>/<unit>/<lesson-id>/, replacing any approved version.
// - An overlay draft has no notes.md: its files are added to (or replace files in) the approved lesson, e.g. a
//   lesson's Python variant (notes.python.md, problem/solution.py, ...). It is validated as the approved lesson
//   with the draft's files laid over it.
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import type { BuiltLesson } from '../../src/content/schema.ts';
import { approvedLessonIds, buildContent } from './build.ts';
import { formatDir } from './format.ts';
import {
  approvedDirFor,
  draftDirFor,
  loadLessonDir,
  loadSyllabus,
  relPath,
  type ContentPaths,
  type Issue,
  type LessonPlace,
} from './load.ts';

export interface LoadedDraft {
  id: string;
  dir: string;
  place: LessonPlace | null;
  lesson: BuiltLesson | null;
  issues: Issue[];
  /** True when an approved lesson with this id already exists (approving a full draft would replace it). */
  replacesApproved: boolean;
  /** An overlay draft: its files are laid over the approved lesson. */
  overlay: boolean;
}

/** Files in a folder, as forward-slash paths relative to it. */
export function filesIn(dir: string): string[] {
  const out: string[] = [];
  const walk = (d: string) => {
    for (const name of readdirSync(d)) {
      const full = join(d, name);
      if (statSync(full).isDirectory()) walk(full);
      else out.push(relative(dir, full).replaceAll('\\', '/'));
    }
  };
  if (existsSync(dir)) walk(dir);
  return out.sort();
}

/**
 * Moves a folder. Windows (and OneDrive) refuse to rename a folder that a file watcher has open, so fall back to
 * copying it and deleting the original.
 */
export function moveDir(from: string, to: string) {
  mkdirSync(dirname(to), { recursive: true });
  try {
    renameSync(from, to);
  } catch (e) {
    const code = (e as NodeJS.ErrnoException).code;
    if (code !== 'EPERM' && code !== 'EBUSY' && code !== 'EACCES' && code !== 'EXDEV') throw e;
    cpSync(from, to, { recursive: true, errorOnExist: true, force: false });
    rmSync(from, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
}

export function draftIds(paths: ContentPaths): string[] {
  if (!existsSync(paths.drafts)) return [];
  return readdirSync(paths.drafts)
    .filter((n) => !n.startsWith('.') && !n.startsWith('_') && statSync(join(paths.drafts, n)).isDirectory())
    .sort();
}

/** What every draft load needs from the approved content; load it once when loading many drafts. */
export interface DraftContext {
  syllabus: ReturnType<typeof loadSyllabus>;
  approved: Set<string>;
}

export function draftContext(paths: ContentPaths): DraftContext {
  return { syllabus: loadSyllabus(paths), approved: approvedLessonIds(paths) };
}

export function loadDraft(paths: ContentPaths, id: string, ctx: DraftContext = draftContext(paths)): LoadedDraft {
  const dir = draftDirFor(paths, id);
  const { places, issues: syllabusIssues } = ctx.syllabus;
  const place = places.get(id) ?? null;
  const approved = ctx.approved;
  const overlay = !existsSync(join(dir, 'notes.md'));
  if (!place)
    return {
      id,
      dir,
      place,
      lesson: null,
      issues: [...syllabusIssues, { file: relPath(paths, dir), message: `"${id}" is not in syllabus.yaml` }],
      replacesApproved: approved.has(id),
      overlay,
    };
  const known = new Set([...approved, id]);
  if (overlay) {
    if (!approved.has(id))
      return {
        id,
        dir,
        place,
        lesson: null,
        issues: [
          {
            file: relPath(paths, join(dir, 'notes.md')),
            message: 'missing (only drafts of approved lessons may leave it out)',
          },
        ],
        replacesApproved: false,
        overlay,
      };
    const loaded = loadLessonDir({
      paths,
      dir: approvedDirFor(paths, place),
      overlayDir: dir,
      place,
      knownLessons: known,
    });
    return { id, dir, place, ...loaded, replacesApproved: false, overlay };
  }
  const loaded = loadLessonDir({ paths, dir, place, knownLessons: known });
  return { id, dir, place, ...loaded, replacesApproved: approved.has(id), overlay };
}

export function loadDrafts(paths: ContentPaths): LoadedDraft[] {
  const ctx = draftContext(paths);
  return draftIds(paths).map((id) => loadDraft(paths, id, ctx));
}

/**
 * Formats a valid draft with Prettier and moves it into content/. Refuses if the draft has issues or if the whole
 * content tree would then fail to build (e.g. it drops a shipped card id). An existing approved version is moved to
 * content/_drafts/_replaced/<id>-<timestamp>/ rather than deleted.
 */
export async function approveDraft(
  paths: ContentPaths,
  id: string,
): Promise<{ ok: true; dir: string } | { ok: false; issues: Issue[] }> {
  let draft = loadDraft(paths, id);
  if (!draft.lesson || !draft.place || draft.issues.length)
    return { ok: false, issues: draft.issues.length ? draft.issues : [{ file: id, message: 'draft did not load' }] };

  // Formatting only changes layout, but load it again so what ships is exactly what was validated.
  if ((await formatDir(draft.dir)).length) {
    draft = loadDraft(paths, id);
    if (!draft.lesson || !draft.place || draft.issues.length)
      return { ok: false, issues: draft.issues.length ? draft.issues : [{ file: id, message: 'draft did not load' }] };
  }

  const target = approvedDirFor(paths, draft.place);
  if (draft.overlay) return approveOverlay(paths, draft.dir, target, id);
  let backup: string | null = null;
  if (existsSync(target)) {
    backup = join(paths.drafts, '_replaced', `${id}-${Date.now()}`);
    moveDir(target, backup);
  }
  moveDir(draft.dir, target);

  const after = buildContent(paths);
  if (after.issues.length) {
    // Put everything back the way it was.
    moveDir(target, draft.dir);
    if (backup) moveDir(backup, target);
    return { ok: false, issues: after.issues };
  }
  return { ok: true, dir: target };
}

/**
 * Copies an overlay draft's files into the approved lesson. Files it replaces are kept in
 * content/_drafts/_replaced/<id>-<timestamp>/. Everything is put back if the content then fails to build.
 */
function approveOverlay(
  paths: ContentPaths,
  draftDir: string,
  target: string,
  id: string,
): { ok: true; dir: string } | { ok: false; issues: Issue[] } {
  const files = filesIn(draftDir);
  const backup = join(paths.drafts, '_replaced', `${id}-${Date.now()}`);
  const replaced: string[] = [];
  for (const file of files) {
    const to = join(target, file);
    if (existsSync(to)) {
      mkdirSync(dirname(join(backup, file)), { recursive: true });
      copyFileSync(to, join(backup, file));
      replaced.push(file);
    }
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(join(draftDir, file), to);
  }
  const after = buildContent(paths);
  if (after.issues.length) {
    for (const file of files) {
      if (replaced.includes(file)) copyFileSync(join(backup, file), join(target, file));
      else rmSync(join(target, file), { force: true });
    }
    return { ok: false, issues: after.issues };
  }
  rmSync(draftDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  return { ok: true, dir: target };
}
