import { MOCK_CURRICULUM } from '../data/curriculum.mock';
import type { Track } from '../data/types';

/**
 * Guests can try the first unit of every track without an account; everything else asks them to
 * sign in so progress isn't stranded on one device. Phase 3 replaces the mock curriculum.
 */
export function isGuestLesson(lessonId: string, tracks: Track[] = MOCK_CURRICULUM): boolean {
  return tracks.some((t) => t.units[0]?.lessons.some((l) => l.id === lessonId));
}
