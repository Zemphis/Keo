// Unit test-out: a one-pass quiz drawn from the drills of a unit's unfinished lessons. Passing marks them done.
import type { BuiltLesson, Drill } from '../content/schema';
import { rng, shuffle } from './grading';

/** Drills sampled from each lesson. */
export const PER_LESSON = 2;
/** Share of first-try answers that must be right to pass. */
export const PASS_RATE = 0.8;

export interface Question {
  lessonId: string;
  drill: Drill;
}

/** Up to PER_LESSON random drills from each lesson, in lesson order. */
export function pickQuestions(lessons: BuiltLesson[], seed: number): Question[] {
  const random = rng(seed);
  return lessons.flatMap((l) =>
    shuffle(l.drills, random)
      .slice(0, PER_LESSON)
      .map((drill) => ({ lessonId: l.id, drill })),
  );
}

/** How many wrong answers a quiz of `total` questions allows while still passing. */
export function allowedMisses(total: number): number {
  return total - Math.ceil(total * PASS_RATE - 1e-9);
}
