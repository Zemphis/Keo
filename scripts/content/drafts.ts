// Drafts live in content/_drafts/<lesson-id>/ with the same files as an approved lesson. They are git-ignored
// and never built into the app until approved, which moves them to content/<track>/<unit>/<lesson-id>/.
import { existsSync, mkdirSync, readdirSync, renameSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { BuiltLesson } from '../../src/content/schema.ts';
import { approvedLessonIds, buildContent } from './build.ts';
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
  /** True when an approved lesson with this id already exists (approving would replace it). */
  replacesApproved: boolean;
}

export function draftIds(paths: ContentPaths): string[] {
  if (!existsSync(paths.drafts)) return [];
  return readdirSync(paths.drafts)
    .filter((n) => !n.startsWith('.') && !n.startsWith('_') && statSync(join(paths.drafts, n)).isDirectory())
    .sort();
}

export function loadDraft(paths: ContentPaths, id: string): LoadedDraft {
  const dir = draftDirFor(paths, id);
  const { places, issues: syllabusIssues } = loadSyllabus(paths);
  const place = places.get(id) ?? null;
  const approved = approvedLessonIds(paths);
  if (!place)
    return {
      id,
      dir,
      place,
      lesson: null,
      issues: [...syllabusIssues, { file: relPath(paths, dir), message: `"${id}" is not in syllabus.yaml` }],
      replacesApproved: approved.has(id),
    };
  const known = new Set([...approved, id]);
  const loaded = loadLessonDir({ paths, dir, place, knownLessons: known });
  return { id, dir, place, ...loaded, replacesApproved: approved.has(id) };
}

export function loadDrafts(paths: ContentPaths): LoadedDraft[] {
  return draftIds(paths).map((id) => loadDraft(paths, id));
}

/**
 * Moves a valid draft into content/. Refuses if the draft has issues or if the whole content tree would then
 * fail to build (e.g. it drops a shipped card id). An existing approved version is moved to
 * content/_drafts/_replaced/<id>-<timestamp>/ rather than deleted.
 */
export function approveDraft(
  paths: ContentPaths,
  id: string,
): { ok: true; dir: string } | { ok: false; issues: Issue[] } {
  const draft = loadDraft(paths, id);
  if (!draft.lesson || !draft.place || draft.issues.length)
    return { ok: false, issues: draft.issues.length ? draft.issues : [{ file: id, message: 'draft did not load' }] };

  const target = approvedDirFor(paths, draft.place);
  let backup: string | null = null;
  if (existsSync(target)) {
    backup = join(paths.drafts, '_replaced', `${id}-${Date.now()}`);
    mkdirSync(dirname(backup), { recursive: true });
    renameSync(target, backup);
  }
  mkdirSync(dirname(target), { recursive: true });
  renameSync(draft.dir, target);

  const after = buildContent(paths);
  if (after.issues.length) {
    // Put everything back the way it was.
    renameSync(target, draft.dir);
    if (backup) renameSync(backup, target);
    return { ok: false, issues: after.issues };
  }
  return { ok: true, dir: target };
}
