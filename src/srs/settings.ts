import type { QueueLimits } from './queue';

/** Review settings: daily limits for the queue. */
export type ReviewSettings = QueueLimits;

export const DEFAULT_REVIEW_SETTINGS: ReviewSettings = { newPerDay: 20, reviewsPerDay: 200 };

export const LIMIT_BOUNDS = {
  newPerDay: { min: 0, max: 999 },
  reviewsPerDay: { min: 0, max: 9999 },
} as const;

function clampInt(v: unknown, { min, max }: { min: number; max: number }, fallback: number): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
}

/** Reads settings saved by any version of the app (or typed by hand), falling back to defaults field by field. */
export function parseReviewSettings(raw: unknown): ReviewSettings {
  const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    newPerDay: clampInt(o.newPerDay, LIMIT_BOUNDS.newPerDay, DEFAULT_REVIEW_SETTINGS.newPerDay),
    reviewsPerDay: clampInt(o.reviewsPerDay, LIMIT_BOUNDS.reviewsPerDay, DEFAULT_REVIEW_SETTINGS.reviewsPerDay),
  };
}
