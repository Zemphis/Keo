// Streaks and streak freezes, worked out from daily_stats alone, so every device that has the same rows shows the
// same streak and nothing extra needs storing or syncing.
//
// Rules:
//  - A day counts when its goal was met (daily_stats.goal_met).
//  - Every 7th day of a streak earns a freeze; at most MAX_FREEZES are banked.
//  - A missed day while a streak is running spends a freeze automatically: the streak survives but doesn't grow.
//    With no freeze left, the streak goes back to 0.
//  - Today is never a miss: until the goal is met the streak shows through yesterday.

export const MAX_FREEZES = 2;
export const DAYS_PER_FREEZE = 7;

/** `none`: before the first goal day, so not a miss. */
export type DayStatus = 'met' | 'frozen' | 'missed' | 'today' | 'none';

export interface StreakDay {
  day: string;
  status: DayStatus;
}

export interface Streak {
  /** Goal days in the current streak (today included once met). */
  current: number;
  /** Freezes banked now. */
  freezes: number;
  /** Whether today's goal has been met. */
  todayMet: boolean;
  /** Longest streak ever. */
  best: number;
  /** The last `historyDays` days, oldest first, ending today. */
  history: StreakDay[];
}

/** 'YYYY-MM-DD' plus `n` days (calendar arithmetic, no time zones involved). */
export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function computeStreak(
  rows: readonly { day: string; goal_met: boolean }[],
  today: string,
  historyDays = 14,
): Streak {
  const met = new Set(rows.filter((r) => r.goal_met).map((r) => r.day));
  const first = [...met].filter((d) => d <= today).sort()[0];
  const status = new Map<string, DayStatus>();
  let current = 0;
  let freezes = 0;
  let best = 0;

  const count = () => {
    current++;
    best = Math.max(best, current);
    if (current % DAYS_PER_FREEZE === 0) freezes = Math.min(MAX_FREEZES, freezes + 1);
  };

  if (first) {
    for (let d = first; d < today; d = addDays(d, 1)) {
      if (met.has(d)) {
        count();
        status.set(d, 'met');
      } else if (current > 0 && freezes > 0) {
        freezes--;
        status.set(d, 'frozen');
      } else {
        current = 0;
        status.set(d, 'missed');
      }
    }
  }
  const todayMet = met.has(today);
  if (todayMet) count();
  status.set(today, todayMet ? 'met' : 'today');

  const history: StreakDay[] = [];
  for (let i = historyDays - 1; i >= 0; i--) {
    const day = addDays(today, -i);
    history.push({ day, status: status.get(day) ?? (first && day > first ? 'missed' : 'none') });
  }
  return { current, freezes, todayMet, best, history };
}
