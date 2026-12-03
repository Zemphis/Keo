// The curriculum as the shell shows it: content (src/content/schema.ts) merged with the user's progress.

export type LessonStatus = 'locked' | 'available' | 'in_progress' | 'done';

export interface LessonSummary {
  id: string;
  title: string;
  status: LessonStatus;
  /** Review cards from this lesson that are due today. */
  dueCount: number;
}

export interface Unit {
  id: string;
  title: string;
  lessons: LessonSummary[];
}

export interface Track {
  id: string;
  title: string;
  units: Unit[];
}
