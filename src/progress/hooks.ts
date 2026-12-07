import { use, useMemo } from 'react';
import { browserTimeZone, useAuth } from '../auth/auth';
import { loadCurriculum, toTracks } from '../content/client';
import { useLanguage } from '../content/useLanguage';
import { localDb } from '../db/localDb';
import { useDataOwner } from '../db/owner';
import type { LessonProgressRow } from '../db/types';
import type { Track } from '../data/types';
import { useDueSummary } from '../srs/hooks';
import { localDay } from './day';
import { useLiveQuery } from './useLiveQuery';

export type ProgressMap = ReadonlyMap<string, LessonProgressRow>;
const EMPTY: ProgressMap = new Map();

/** Every lesson the current owner has started or finished, by lesson id; null until loaded. */
export function useLessonProgressMap(): ProgressMap | null {
  const owner = useDataOwner();
  return useLiveQuery(
    async () => {
      const rows = await localDb().lesson_progress.where('owner').equals(owner).toArray();
      return new Map(rows.map((r) => [r.lesson_id, r])) as ProgressMap;
    },
    [owner],
    null,
  );
}

/**
 * The curriculum with each lesson's status from local progress and its cards due today (every lesson shows as available until progress
 * has loaded). Suspends until the curriculum has loaded.
 */
export function useTracks(): Track[] {
  const index = use(loadCurriculum());
  const progress = useLessonProgressMap() ?? EMPTY;
  const { byLesson } = useDueSummary();
  const [language] = useLanguage();
  return useMemo(() => toTracks(index, progress, byLesson, language), [index, progress, byLesson, language]);
}

/** Time zone for calendar days: the profile's, else the browser's. */
export function useTimeZone(): string | null {
  const { state } = useAuth();
  return (state.status === 'signed_in' ? state.profile?.timezone : null) ?? browserTimeZone();
}

/** Today's XP for the current owner, live. */
export function useTodayXp(): number {
  const owner = useDataOwner();
  const timeZone = useTimeZone();
  return useLiveQuery(
    async () => (await localDb().daily_stats.get([owner, localDay(new Date(), timeZone)]))?.xp ?? 0,
    [owner, timeZone],
    0,
  );
}
