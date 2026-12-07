import { use, useMemo } from 'react';
import { PawPrint } from '../components/Cat/Cat';
import { Link } from 'react-router';
import { useAuth } from '../auth/auth';
import { buttonClass } from '../components/Button/buttonClass';
import { Icon } from '../components/Icon/Icon';
import { ProgressRing } from '../components/ProgressRing/ProgressRing';
import { loadCurriculum } from '../content/client';
import type { Track } from '../data/types';
import { localDb } from '../db/localDb';
import { useDataOwner } from '../db/owner';
import { useStatus } from '../hooks/useStatus';
import { useLessonProgressMap, useTracks } from '../progress/hooks';
import { trackMastery, type TrackMastery } from '../progress/mastery';
import { MAX_FREEZES, type DayStatus } from '../progress/streak';
import { useLiveQuery } from '../progress/useLiveQuery';
import { useStreak } from '../progress/useStreak';
import { allCardStates } from '../srs/hooks';
import styles from './Home.module.css';
import page from './Page.module.css';

function nextLesson(tracks: Track[]) {
  for (const t of tracks)
    for (const u of t.units)
      for (const l of u.lessons)
        if (l.status === 'in_progress' || l.status === 'available') return { lesson: l, track: t, unit: u };
  return null;
}

const DAY_LABEL: Record<DayStatus, string> = {
  met: 'goal met',
  frozen: 'covered by a streak freeze',
  missed: 'goal missed',
  today: 'today, goal not met yet',
  none: 'no streak yet',
};

const dayName = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

/** The Today dashboard: what to do now, the streak, and progress per track. */
export default function Home() {
  const { dueToday, goal } = useStatus();
  const streak = useStreak(14);
  const { state } = useAuth();
  const next = nextLesson(useTracks());
  const left = Math.max(0, goal.target - goal.done);

  return (
    <div className={`${page.page} ${page.wide}`} data-testid="home">
      <h1 className={page.title}>Today</h1>
      <p className={page.lead}>
        {streak.todayMet
          ? 'Daily goal met. Anything more is a bonus.'
          : `${left} XP to today's goal${streak.current > 0 ? ` to keep your ${streak.current}-day streak growing` : ''}.`}
      </p>

      <div className={page.cards}>
        <div className={page.card} data-testid="home-due">
          <span className={page.cardLabel}>Due reviews</span>
          <span className={page.cardValue}>{dueToday}</span>
          <Link to="/review" className={buttonClass(dueToday ? 'primary' : 'secondary', 'sm', page.cardAction)}>
            <Icon name="cards" size={14} />
            {dueToday ? 'Start review' : 'Open reviews'}
          </Link>
        </div>
        <div className={page.card} data-testid="home-next">
          <span className={page.cardLabel}>Next lesson</span>
          <span className={page.cardValue}>{next?.lesson.title ?? 'All done'}</span>
          {next && (
            <>
              <span className={page.cardLabel}>
                {next.track.title} › {next.unit.title}
              </span>
              <Link
                to={`/lesson/${next.lesson.id}`}
                className={buttonClass(dueToday ? 'secondary' : 'primary', 'sm', page.cardAction)}
              >
                {next.lesson.status === 'in_progress' ? 'Continue' : 'Start'}
              </Link>
            </>
          )}
        </div>
        <div className={page.card} data-testid="home-goal">
          <span className={page.cardLabel}>Daily goal</span>
          <div className={styles.goal}>
            <ProgressRing value={goal.done / goal.target} size={64} stroke={6} label="Daily goal">
              {Math.min(100, Math.round((goal.done / goal.target) * 100))}%
            </ProgressRing>
            <div className={styles.goalText}>
              <strong>
                {goal.done}/{goal.target} XP
              </strong>
              <span className={page.cardLabel}>{streak.todayMet ? 'Met for today' : `${left} XP to go`}</span>
            </div>
          </div>
          <Link to="/settings" className={styles.subtleLink}>
            Change goal
          </Link>
        </div>
      </div>

      <section className={styles.section} aria-labelledby="streak-title">
        <h2 id="streak-title" className={page.sectionTitle}>
          Streak
        </h2>
        <div className={styles.streak} data-testid="home-streak">
          <div className={styles.streakCount} data-met={streak.todayMet}>
            <Icon name="flame" size={28} />
            <span>
              <strong data-testid="streak-current">{streak.current}</strong> {streak.current === 1 ? 'day' : 'days'}
            </span>
          </div>
          <div className={styles.streakMeta}>
            <span>Best: {streak.best}</span>
            <span
              className={styles.freezes}
              data-testid="streak-freezes"
              title="A freeze covers one missed day. You earn one every 7 days of streak and can keep two."
            >
              {Array.from({ length: MAX_FREEZES }, (_, i) => (
                <Icon key={i} name="snowflake" size={14} data-on={i < streak.freezes} />
              ))}
              {streak.freezes} of {MAX_FREEZES} freezes
            </span>
          </div>
          <ol className={styles.days} aria-label="Last 14 days">
            {streak.history.map((d) => (
              <li key={d.day} data-status={d.status} title={`${dayName(d.day)}: ${DAY_LABEL[d.status]}`}>
                {/* A trail of paw prints, left and right, across the days the goal was met. */}
                {d.status === 'met' && <PawPrint size={12} />}
                <span className="sr-only">
                  {dayName(d.day)}: {DAY_LABEL[d.status]}
                </span>
              </li>
            ))}
          </ol>
          {state.status === 'guest' && (
            <p className={page.cardLabel}>
              Your streak is saved on this device. <Link to="/signin">Sign in</Link> to keep it everywhere.
            </p>
          )}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="tracks-title">
        <h2 id="tracks-title" className={page.sectionTitle}>
          Tracks
        </h2>
        <Mastery />
      </section>
    </div>
  );
}

function Mastery() {
  const index = use(loadCurriculum());
  const owner = useDataOwner();
  const progress = useLessonProgressMap();
  const cards = useLiveQuery(() => allCardStates(localDb(), owner), [owner], null);
  const tracks = useMemo(
    () => (progress && cards ? trackMastery(index, progress, cards) : null),
    [index, progress, cards],
  );
  if (!tracks) return <div className={styles.tracks} aria-busy="true" />;
  if (!tracks.length) return <p className={page.cardLabel}>No lessons are published yet.</p>;
  return (
    <ul className={styles.tracks} data-testid="home-mastery">
      {tracks.map((t) => (
        <TrackRow key={t.id} track={t} />
      ))}
    </ul>
  );
}

function Bar({ value, total, tone, label }: { value: number; total: number; tone: 'accent' | 'teal'; label: string }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className={styles.barRow}>
      <span className={styles.barLabel}>{label}</span>
      <span
        className={styles.bar}
        data-tone={tone}
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={value}
      >
        <span style={{ width: `${pct}%` }} />
      </span>
      <span className={styles.barValue}>
        {value}/{total}
      </span>
    </div>
  );
}

function TrackRow({ track }: { track: TrackMastery }) {
  return (
    <li className={styles.track} data-track-id={track.id}>
      <strong>{track.title}</strong>
      <Bar value={track.lessons.done} total={track.lessons.total} tone="accent" label="Lessons done" />
      <Bar value={track.cards.mature} total={track.cards.total} tone="teal" label="Cards mastered" />
      <span className={page.cardLabel}>
        {track.cards.started} of {track.cards.total} cards in your reviews; mastered means not due again for 3+ weeks.
      </span>
    </li>
  );
}
