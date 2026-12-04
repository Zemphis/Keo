import { DEFAULT_REVIEW_SETTINGS, type ReviewSettings } from './settings';

/** The learner's review settings and a setter. Defaults for now; saved settings arrive with the Settings page. */
export function useReviewSettings(): [ReviewSettings, (next: ReviewSettings) => Promise<void>] {
  return [DEFAULT_REVIEW_SETTINGS, async () => {}];
}
