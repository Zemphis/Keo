import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { BarChart, type BarSeries } from '../components/BarChart/BarChart';
import { Button } from '../components/Button/Button';
import { Icon } from '../components/Icon/Icon';
import { useLessonPlaces } from '../content/client';
import { useTimeZone } from '../progress/hooks';
import { useNow } from '../srs/hooks';
import { lessonIdOf } from '../srs/queue';
import {
  countByMaturity,
  dueForecast,
  MATURE_DAYS,
  MATURITIES,
  retention,
  reviewsPerDay,
  type Retention,
} from '../srs/stats';
import { useReviewData } from '../srs/useReviewData';
import styles from './Page.module.css';
import statStyles from './Stats.module.css';

const RATING_SERIES: BarSeries[] = [
  { label: 'Again', color: 'var(--viz-again)' },
  { label: 'Hard', color: 'var(--viz-hard)' },
  { label: 'Good', color: 'var(--viz-good)' },
  { label: 'Easy', color: 'var(--viz-easy)' },
];
const DUE_SERIES: BarSeries[] = [{ label: 'cards due', color: 'var(--viz-good)' }];
const RANGES = [30, 90] as const;
const MATURITY_LABEL = { new: 'New', learning: 'Learning', young: 'Young', mature: 'Mature' } as const;

/** Days are 'YYYY-MM-DD' calendar dates; format them as dates, not instants. */
const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
const longDate = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});
const asDate = (day: string) => new Date(`${day}T12:00:00Z`);

function percent(r: Retention): string {
  return r.reviews ? `${Math.round((r.passed / r.reviews) * 100)}%` : '–';
}

function Tile({ label, value, hint, testId }: { label: string; value: string; hint?: string; testId?: string }) {
  return (
    <div className={styles.card}>
      <span className={styles.cardLabel}>{label}</span>
      <span className={styles.cardValue} data-testid={testId}>
        {value}
      </span>
      {hint && <span className={statStyles.hint}>{hint}</span>}
    </div>
  );
}

export default function Stats() {
  const [range, setRange] = useState<(typeof RANGES)[number]>(30);
  const data = useReviewData(90);
  const timeZone = useTimeZone();
  const now = useNow();
  const places = useLessonPlaces();

  const stats = useMemo(() => {
    if (!data) return null;
    const perDay = reviewsPerDay(data.logs, now, timeZone, range);
    const since = new Date(now.getTime() - range * 86_400_000);
    return {
      perDay,
      today: perDay[perDay.length - 1].counts.reduce((a, b) => a + b, 0),
      inRange: perDay.reduce((n, d) => n + d.counts.reduce((a, b) => a + b, 0), 0),
      retention: retention(data.logs, since),
      forecast: dueForecast(data.rows, now, timeZone, 30),
      counts: countByMaturity(data.rows, (r) => places.get(lessonIdOf(r.card_id))?.trackTitle ?? 'Other'),
    };
  }, [data, now, timeZone, range, places]);

  return (
    <div className={`${styles.page} ${styles.wide}`} data-testid="stats">
      <div className={statStyles.header}>
        <h1 className={styles.title}>Stats</h1>
        <div role="group" aria-label="Time range" className={statStyles.range}>
          {RANGES.map((r) => (
            <Button
              key={r}
              size="sm"
              variant={range === r ? 'primary' : 'secondary'}
              aria-pressed={range === r}
              onClick={() => setRange(r)}
            >
              {r} days
            </Button>
          ))}
        </div>
      </div>

      {stats && data && data.rows.length === 0 ? (
        <div className={styles.empty}>
          <Icon name="cards" size={32} />
          <strong>No cards yet</strong>
          <span>Complete a lesson and its cards join your reviews; your stats show up here.</span>
        </div>
      ) : stats ? (
        <>
          <div className={styles.cards}>
            <Tile label="Reviews today" value={String(stats.today)} testId="stats-today" />
            <Tile label={`Reviews, last ${range} days`} value={String(stats.inRange)} />
            <Tile
              label="Retention"
              value={percent(stats.retention.all)}
              hint={`${stats.retention.all.reviews} reviews of graduated cards`}
              testId="stats-retention"
            />
            <Tile label="Cards" value={String(data!.rows.length)} />
          </div>

          <section className={statStyles.section}>
            <h2 className={statStyles.sectionTitle}>Reviews per day</h2>
            <BarChart
              series={RATING_SERIES}
              label={`Reviews per day by rating, last ${range} days`}
              labelEvery={range === 30 ? 7 : 14}
              data={stats.perDay.map((d) => ({
                label: shortDate.format(asDate(d.day)),
                title: longDate.format(asDate(d.day)),
                values: d.counts,
              }))}
            />
          </section>

          <section className={statStyles.section}>
            <h2 className={statStyles.sectionTitle}>Retention, last {range} days</h2>
            <p className={statStyles.note}>
              Share of reviews of graduated cards that you didn't forget (anything but Again). Mature cards have an
              interval of {MATURE_DAYS} days or more. The scheduler aims for about 90%.
            </p>
            <div className={styles.cards}>
              <Tile
                label="Young cards"
                value={percent(stats.retention.young)}
                hint={`${stats.retention.young.reviews} reviews`}
              />
              <Tile
                label="Mature cards"
                value={percent(stats.retention.mature)}
                hint={`${stats.retention.mature.reviews} reviews`}
              />
              <Tile label="All" value={percent(stats.retention.all)} hint={`${stats.retention.all.reviews} reviews`} />
            </div>
          </section>

          <section className={statStyles.section}>
            <h2 className={statStyles.sectionTitle}>Due in the next 30 days</h2>
            <BarChart
              series={DUE_SERIES}
              label="Cards coming due per day, next 30 days (overdue cards count as today)"
              labelEvery={7}
              data={stats.forecast.map((d, i) => ({
                label: i === 0 ? 'Today' : shortDate.format(asDate(d.day)),
                title: i === 0 ? 'Today (incl. overdue)' : longDate.format(asDate(d.day)),
                values: [d.due],
              }))}
            />
          </section>

          <section className={statStyles.section}>
            <h2 className={statStyles.sectionTitle}>Cards</h2>
            <div className={statStyles.tableWrap}>
              <table className={statStyles.table} data-testid="card-counts">
                <thead>
                  <tr>
                    <th scope="col">Track</th>
                    {MATURITIES.map((m) => (
                      <th key={m} scope="col">
                        {MATURITY_LABEL[m]}
                      </th>
                    ))}
                    <th scope="col">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {[...stats.counts.groups].map(([track, c]) => (
                    <tr key={track}>
                      <th scope="row">{track}</th>
                      {MATURITIES.map((m) => (
                        <td key={m}>{c[m]}</td>
                      ))}
                      <td>{MATURITIES.reduce((n, m) => n + c[m], 0)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row">All tracks</th>
                    {MATURITIES.map((m) => (
                      <td key={m}>{stats.counts.total[m]}</td>
                    ))}
                    <td>{data!.rows.length}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <p className={statStyles.note}>
              <Link to="/cards">Browse your cards</Link> to see each one's schedule and history.
            </p>
          </section>
        </>
      ) : null}
    </div>
  );
}
