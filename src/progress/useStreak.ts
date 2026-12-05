import { useMemo } from 'react';
import { localDb } from '../db/localDb';
import { useDataOwner } from '../db/owner';
import { useNow } from '../srs/hooks';
import { localDay } from './day';
import { useTimeZone } from './hooks';
import { computeStreak, type Streak } from './streak';
import { useLiveQuery } from './useLiveQuery';

/** The current owner's streak, live (moves on at midnight in their time zone). */
export function useStreak(historyDays = 14): Streak {
  const owner = useDataOwner();
  const timeZone = useTimeZone();
  const today = localDay(useNow(), timeZone);
  const rows = useLiveQuery(
    async () =>
      (await localDb().daily_stats.where('owner').equals(owner).toArray()).map(({ day, goal_met }) => ({
        day,
        goal_met,
      })),
    [owner],
    [],
  );
  return useMemo(() => computeStreak(rows, today, historyDays), [rows, today, historyDays]);
}
