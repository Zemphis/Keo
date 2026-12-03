import type { Track } from '../data/types';

/**
 * Guests can try the first unit of every track without an account; everything else asks them to
 * sign in so progress isn't stranded on one device.
 */
export function isGuestLesson(lessonId: string, tracks: Track[]): boolean {
  return tracks.some((t) => t.units[0]?.lessons.some((l) => l.id === lessonId));
}
