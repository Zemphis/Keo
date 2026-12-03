// Loads the built content (public/content/*.json) on demand. Components read it with React's use(), so they
// suspend while it downloads. Requests are cached per file; a failed one is forgotten so a retry refetches.
import { use } from 'react';
import type { LessonStatus, Track } from '../data/types';
import type { BuiltLesson, CurriculumIndex } from './schema';

const cache = new Map<string, Promise<unknown>>();

export class ContentNotFound extends Error {}

function load<T>(path: string): Promise<T> {
  let p = cache.get(path) as Promise<T> | undefined;
  if (!p) {
    p = fetch(`${import.meta.env.BASE_URL}content/${path}`).then((r) => {
      if (r.status === 404) throw new ContentNotFound(path);
      if (!r.ok) throw new Error(`content/${path}: HTTP ${r.status}`);
      return r.json() as Promise<T>;
    });
    p.catch(() => cache.delete(path));
    cache.set(path, p);
  }
  return p;
}

export const loadCurriculum = () => load<CurriculumIndex>('curriculum.json');
export const loadLesson = (id: string) => load<BuiltLesson>(`lessons/${encodeURIComponent(id)}.json`);

/** Forget everything (e.g. after the dev server rebuilt content). */
export function clearContentCache() {
  cache.clear();
}

/**
 * The curriculum as the shell shows it. Progress (status, due counts) is not tracked yet: every lesson is
 * available and nothing is due. Phases 4 and 5 fill these in from the local progress store.
 */
export function toTracks(index: CurriculumIndex): Track[] {
  const status: LessonStatus = 'available';
  return index.tracks.map((t) => ({
    id: t.id,
    title: t.title,
    units: t.units.map((u) => ({
      id: u.id,
      title: u.title,
      lessons: u.lessons.map((l) => ({ id: l.id, title: l.title, status, dueCount: 0 })),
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

function remember<T>(key: string, p: Promise<T>): Promise<T> {
  cache.set(key, p);
  p.catch(() => cache.delete(key));
  return p;
}

export function findInTracks(tracks: Track[], lessonId: string) {
  for (const track of tracks)
    for (const unit of track.units)
      for (const lesson of unit.lessons) if (lesson.id === lessonId) return { track, unit, lesson };
  return null;
}
