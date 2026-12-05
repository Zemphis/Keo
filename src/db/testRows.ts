// Row builders for tests and the /dev "sample guest progress" button.
import type { CardStateRow, DailyStatsRow, LessonProgressRow, ReviewLogRow, SubmissionRow } from './types';

export const at = (minutes: number) => new Date(Date.UTC(2026, 11, 4, 0, minutes)).toISOString();

export const card = (card_id: string, updated_at: string, reps = 1): CardStateRow => ({
  card_id,
  card_version: 1,
  due: updated_at,
  stability: 1,
  difficulty: 5,
  elapsed_days: 0,
  scheduled_days: 0,
  learning_steps: 0,
  reps,
  lapses: 0,
  state: 1,
  last_review: updated_at,
  updated_at,
});

export const lesson = (lesson_id: string, updated_at: string, xp = 10): LessonProgressRow => ({
  lesson_id,
  lesson_version: 1,
  status: 'completed',
  step: null,
  xp,
  completed_at: updated_at,
  updated_at,
});

export const submission = (problem_id: string, updated_at: string, code = '// guest'): SubmissionRow => ({
  problem_id,
  language: 'cpp',
  code,
  status: null,
  solved_at: null,
  hints_used: 0,
  gave_up_at: null,
  updated_at,
});

export const review = (id: string, card_id: string): ReviewLogRow => ({
  id,
  card_id,
  rating: 3,
  state: 1,
  due: at(10),
  stability: 1,
  difficulty: 5,
  elapsed_days: 0,
  last_elapsed_days: 0,
  scheduled_days: 0,
  learning_steps: 0,
  review: at(0),
  duration_ms: 4000,
});

export const day = (d: string, xp: number, reviews: number, updated_at: string): DailyStatsRow => ({
  day: d,
  xp,
  reviews,
  new_cards: 0,
  lessons_completed: 0,
  seconds: 60,
  goal_met: false,
  updated_at,
});
