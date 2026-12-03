// Placeholder content types for the app shell. Phase 3 replaces these with zod schemas
// generated from the content build.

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

export interface LessonContent {
  id: string;
  title: string;
  /** Concept note in Markdown (GFM + math + Obsidian callouts). */
  notes: string;
}
