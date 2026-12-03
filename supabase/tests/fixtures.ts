// One sample row per progress table, shared by the PGlite and hosted RLS suites.
// user_id is left out: it defaults to auth.uid().

export const PROGRESS_TABLES = ['card_states', 'lesson_progress', 'submissions', 'daily_stats', 'review_log'] as const;
export type ProgressTable = (typeof PROGRESS_TABLES)[number];

/** Columns that identify a row (besides user_id), used to target updates and deletes. */
export const KEY: Record<ProgressTable, string> = {
  card_states: 'card_id',
  lesson_progress: 'lesson_id',
  submissions: 'problem_id',
  daily_stats: 'day',
  review_log: 'id',
};

/** A harmless column each test tries to change on someone else's row. */
export const MUTABLE: Record<ProgressTable, [string, unknown]> = {
  card_states: ['reps', 99],
  lesson_progress: ['xp', 999],
  submissions: ['code', 'hacked'],
  daily_stats: ['xp', 999],
  review_log: ['rating', 4],
};

export function sampleRows(tag: string): Record<ProgressTable, Record<string, unknown>> {
  const now = new Date().toISOString();
  return {
    card_states: { card_id: `card-${tag}`, due: now, state: 0, updated_at: now },
    lesson_progress: { lesson_id: `lesson-${tag}`, status: 'in_progress', step: 'learn', xp: 5, updated_at: now },
    submissions: { problem_id: `problem-${tag}`, language: 'cpp', code: `// ${tag}`, updated_at: now },
    daily_stats: { day: '2026-12-04', xp: 10, reviews: 3, updated_at: now },
    review_log: {
      id: crypto.randomUUID(),
      card_id: `card-${tag}`,
      rating: 3,
      state: 1,
      due: now,
      stability: 2.3,
      difficulty: 5.1,
      scheduled_days: 0,
      review: now,
    },
  };
}
