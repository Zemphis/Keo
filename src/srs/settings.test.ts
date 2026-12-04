import { describe, expect, it } from 'vitest';
import { DEFAULT_REVIEW_SETTINGS, parseReviewSettings } from './settings';

describe('parseReviewSettings', () => {
  it('falls back to the defaults for missing or broken values', () => {
    expect(parseReviewSettings(undefined)).toEqual(DEFAULT_REVIEW_SETTINGS);
    expect(parseReviewSettings('nonsense')).toEqual(DEFAULT_REVIEW_SETTINGS);
    expect(parseReviewSettings({ newPerDay: 'x', reviewsPerDay: null })).toEqual(DEFAULT_REVIEW_SETTINGS);
  });

  it('keeps each valid field on its own', () => {
    expect(parseReviewSettings({ newPerDay: 5 })).toEqual({ ...DEFAULT_REVIEW_SETTINGS, newPerDay: 5 });
  });

  it('accepts numeric strings from form fields, rounds and clamps', () => {
    expect(parseReviewSettings({ newPerDay: '7', reviewsPerDay: '2.6' })).toEqual({ newPerDay: 7, reviewsPerDay: 3 });
    expect(parseReviewSettings({ newPerDay: -4, reviewsPerDay: 1e9 })).toEqual({ newPerDay: 0, reviewsPerDay: 9999 });
    expect(parseReviewSettings({ newPerDay: '', reviewsPerDay: '  ' })).toEqual(DEFAULT_REVIEW_SETTINGS);
  });
});
