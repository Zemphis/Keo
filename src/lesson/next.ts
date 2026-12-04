import type { Track } from '../data/types';

/** The lesson to suggest next: the first not-done lesson after this one, else the first not-done anywhere. */
export function nextLessonAfter(tracks: Track[], lessonId: string) {
  const all = tracks.flatMap((t) => t.units.flatMap((u) => u.lessons));
  const at = all.findIndex((l) => l.id === lessonId);
  const open = (l: (typeof all)[number]) => l.id !== lessonId && l.status !== 'done';
  return all.slice(at + 1).find(open) ?? all.slice(0, Math.max(0, at)).find(open) ?? null;
}
