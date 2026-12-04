// Loads the built content (public/content/*.json) on demand. Components read it with React's use(), so they
// suspend while it downloads. Requests are cached per file. A failed request stays cached until retryFailedContent()
// (ContentBoundary's Retry, or navigating): React must re-read the same rejected promise to see the error. Dropping
// it at once made every re-render start a new request, so a failure looked like loading forever.
import { use } from 'react';
import type { LessonStatus, Track } from '../data/types';
import type { LessonProgressRow } from '../db/types';
import type { BuiltLesson, CurriculumIndex } from './schema';

const cache = new Map<string, Promise<unknown>>();
const failed = new Set<string>();

function track<T>(key: string, p: Promise<T>): Promise<T> {
  cache.set(key, p);
  p.catch(() => {
    if (cache.get(key) === p) failed.add(key);
  });
  return p;
}

/** Forgets failed requests so the next read tries again. */
export function retryFailedContent() {
  for (const key of failed) cache.delete(key);
  failed.clear();
}

export class ContentNotFound extends Error {}

function load<T>(path: string): Promise<T> {
  let p = cache.get(path) as Promise<T> | undefined;
  if (!p) {
    p = fetch(`${import.meta.env.BASE_URL}content/${path}`).then((r) => {
      if (r.status === 404) throw new ContentNotFound(path);
      if (!r.ok) throw new Error(`content/${path}: HTTP ${r.status}`);
      return r.json() as Promise<T>;
    });
    track(path, p);
  }
  return p;
}

export const loadCurriculum = () => load<CurriculumIndex>('curriculum.json');
export const loadLesson = (id: string) => load<BuiltLesson>(`lessons/${encodeURIComponent(id)}.json`);

/** Forget everything (e.g. after the dev server rebuilt content). */
export function clearContentCache() {
  cache.clear();
  failed.clear();
}

/**
 * The curriculum as the shell shows it, with each lesson's status from the learner's progress. Every lesson is
 * open (no locks): the order is a recommendation. `due` gives each lesson's cards due today.
 */
export function toTracks(
  index: CurriculumIndex,
  progress: ReadonlyMap<string, Pick<LessonProgressRow, 'status'>> = new Map(),
  due: ReadonlyMap<string, number> = new Map(),
): Track[] {
  const statusOf = (id: string): LessonStatus => {
    const s = progress.get(id)?.status;
    return s === 'completed' ? 'done' : s === 'in_progress' ? 'in_progress' : 'available';
  };
  return index.tracks.map((t) => ({
    id: t.id,
    title: t.title,
    units: t.units.map((u) => ({
      id: u.id,
      title: u.title,
      lessons: u.lessons.map((l) => ({
        id: l.id,
        title: l.title,
        status: statusOf(l.id),
        dueCount: due.get(l.id) ?? 0,
      })),
    })),
  }));
}

const tracksCache = new WeakMap<CurriculumIndex, Track[]>();

/** Suspends until the curriculum has loaded. */
export function useCurriculum(): Track[] {
  const index = use(loadCurriculum());
  let tracks = tracksCache.get(index);
  if (!tracks) tracksCache.set(index, (tracks = toTracks(index)));
  return tracks;
}

/** Suspends until the lesson has loaded; null when no such lesson exists. */
export function useLesson(id: string): BuiltLesson | null {
  return use(
    (cache.get(`lesson-or-null:${id}`) as Promise<BuiltLesson | null> | undefined) ??
      remember(
        `lesson-or-null:${id}`,
        loadLesson(id).catch((e) => {
          if (e instanceof ContentNotFound) return null;
          throw e;
        }),
      ),
  );
}

const remember = track;

export function findInTracks(tracks: Track[], lessonId: string) {
  for (const track of tracks)
    for (const unit of track.units)
      for (const lesson of unit.lessons) if (lesson.id === lessonId) return { track, unit, lesson };
  return null;
}

/** Suspends until every listed lesson has loaded (e.g. a whole unit, for its test-out quiz). */
export function useLessons(ids: string[]): BuiltLesson[] {
  const key = `lessons:${ids.join(',')}`;
  return use(
    (cache.get(key) as Promise<BuiltLesson[]> | undefined) ??
      remember(key, Promise.all(ids.map((id) => loadLesson(id)))),
  );
}

export interface LessonPlace {
  lessonTitle: string;
  trackId: string;
  trackTitle: string;
}

const placesCache = new WeakMap<CurriculumIndex, Map<string, LessonPlace>>();

/** Where each lesson sits in the curriculum, by lesson id. Suspends until the curriculum has loaded. */
export function useLessonPlaces(): ReadonlyMap<string, LessonPlace> {
  const index = use(loadCurriculum());
  let places = placesCache.get(index);
  if (!places) {
    places = new Map();
    for (const t of index.tracks)
      for (const u of t.units)
        for (const l of u.lessons) places.set(l.id, { lessonTitle: l.title, trackId: t.id, trackTitle: t.title });
    placesCache.set(index, places);
  }
  return places;
}
