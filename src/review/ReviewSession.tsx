import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { RightPanel } from '../app/RightPanel';
import { Button, IconButton } from '../components/Button/Button';
import { buttonClass } from '../components/Button/buttonClass';
import { SleepingCat } from '../components/Cat/Cat';
import { Icon } from '../components/Icon/Icon';
import { Modal } from '../components/Modal/Modal';
import { ContentBoundary } from '../content/ContentBoundary';
import { useLesson } from '../content/client';
import { problemLanguage } from '../content/resolve';
import { useLanguage } from '../content/useLanguage';
import type { BuiltLesson, Card } from '../content/schema';
import { localDb } from '../db/localDb';
import { useDataOwner } from '../db/owner';
import type { CardStateRow, ReviewLogRow } from '../db/types';
import { isProblemItem, startResolve } from '../problem/submission';
import { useTimeZone } from '../progress/hooks';
import { localDay } from '../progress/day';
import { rowToCard } from '../srs/cardRow';
import { allCardStates, recentLogs } from '../srs/hooks';
import { countToday, kindOf, lessonIdOf, planReviews, type QueueKind } from '../srs/queue';
import { recordReview, undoReview, type ReviewUndo } from '../srs/review';
import { withSyncLock } from '../sync/engine';
import { useToast } from '../components/Toast/toast';
import { createScheduler, formatInterval, GRADES, Rating, type Grade } from '../srs/scheduler';
import { useReviewSettings } from '../srs/useReviewSettings';
import { CardFace } from './CardFace';
import { CardHistory } from './CardHistory';
import { CARD_TYPE_LABEL, isTyping, revealKey } from './cards';
import styles from './Review.module.css';

const GRADE_LABEL: Record<Grade, string> = {
  [Rating.Again]: 'Again',
  [Rating.Hard]: 'Hard',
  [Rating.Good]: 'Good',
  [Rating.Easy]: 'Easy',
};

interface SessionState {
  rows: Map<string, CardStateRow>;
  logs: ReviewLogRow[];
  /** Cards whose content no longer exists, skipped for this session. */
  missing: ReadonlySet<string>;
  /** When the plan was last worked out. */
  now: Date;
  /** The card on screen. */
  currentId: string | null;
}

interface SessionTotals {
  reviewed: number;
  again: number;
  xp: number;
}

/** The review queue for the current owner. Remount it (key) when the owner changes. */
export function ReviewSession() {
  const owner = useDataOwner();
  const timeZone = useTimeZone();
  const [limits] = useReviewSettings();
  const db = localDb();
  const scheduler = useMemo(() => createScheduler(), []);

  // A snapshot of the owner's cards and recent log, kept up to date by this session's own reviews. The card on
  // screen is chosen when the session moves on (load, a rating, a wake-up), never by a re-render.
  const [s, setS] = useState<SessionState | null>(null);
  const [turn, setTurn] = useState(0);
  const [totals, setTotals] = useState<SessionTotals>({ reviewed: 0, again: 0, xp: 0 });
  // The last rating, while it can still be taken back.
  const [last, setLast] = useState<{ undo: ReviewUndo; grade: Grade; xp: number } | null>(null);
  const undoing = useRef(false);
  const toast = useToast();

  const planFor = useCallback(
    (st: Omit<SessionState, 'currentId'>) =>
      planReviews([...st.rows.values()], {
        now: st.now,
        timeZone,
        limits,
        today: countToday(st.logs, st.now, timeZone),
        exclude: st.missing,
      }),
    [timeZone, limits],
  );
  const advance = useCallback(
    (st: Omit<SessionState, 'currentId'>): SessionState => ({ ...st, currentId: planFor(st).next?.card_id ?? null }),
    [planFor],
  );

  useEffect(() => {
    let live = true;
    const at = new Date();
    void Promise.all([allCardStates(db, owner), recentLogs(db, owner, at)]).then(([rows, logs]) => {
      if (live) setS(advance({ rows: new Map(rows.map((r) => [r.card_id, r])), logs, missing: new Set(), now: at }));
    });
    return () => {
      live = false;
    };
    // Load once per session; later changes come from this session's own reviews.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, owner]);

  const plan = useMemo(() => (s ? planFor(s) : null), [s, planFor]);
  const current = s?.currentId ? (s.rows.get(s.currentId) ?? null) : null;

  // Waiting for a learning card: check again when it comes due (and every 15 s, for the countdown).
  const waitMs = s && !current && plan?.waitUntil ? plan.waitUntil.getTime() - s.now.getTime() : null;
  useEffect(() => {
    if (waitMs === null) return;
    const id = setTimeout(
      () => setS((prev) => prev && advance({ ...prev, now: new Date() })),
      Math.min(Math.max(waitMs, 0) + 250, 15_000),
    );
    return () => clearTimeout(id);
  }, [waitMs, advance]);

  const onRate = useCallback(
    async (row: CardStateRow, grade: Grade, durationMs: number) => {
      const r = await recordReview(db, owner, {
        cardId: row.card_id,
        grade,
        now: new Date(),
        timeZone,
        durationMs,
        scheduler,
      });
      setS(
        (prev) =>
          prev &&
          advance({
            ...prev,
            rows: new Map(prev.rows).set(r.row.card_id, r.row),
            logs: [...prev.logs, r.log],
            now: new Date(),
          }),
      );
      setTotals((t) => ({
        reviewed: t.reviewed + 1,
        again: t.again + (grade === Rating.Again ? 1 : 0),
        xp: t.xp + r.xp,
      }));
      setLast({ undo: r.undo, grade, xp: r.xp });
      setTurn((t) => t + 1);
    },
    [db, owner, timeZone, scheduler, advance],
  );

  const onUndo = useCallback(async () => {
    if (!last || undoing.current) return;
    undoing.current = true;
    try {
      const { undo, grade, xp } = last;
      const ok = await withSyncLock(owner, () => undoReview(db, owner, undo));
      setLast(null);
      if (!ok) {
        toast({ title: "Can't undo that rating", description: 'It has already been synced to your account.' });
        return;
      }
      // Back to the card that was undone, as it was before the rating.
      setS(
        (prev) =>
          prev && {
            ...prev,
            rows: new Map(prev.rows).set(undo.before.card_id, undo.before),
            logs: prev.logs.filter((l) => l.id !== undo.logId),
            now: new Date(),
            currentId: undo.before.card_id,
          },
      );
      setTotals((t) => ({
        reviewed: t.reviewed - 1,
        again: t.again - (grade === Rating.Again ? 1 : 0),
        xp: t.xp - xp,
      }));
      setTurn((t) => t + 1);
    } catch (e) {
      console.error('undo failed', e);
    } finally {
      undoing.current = false;
    }
  }, [last, owner, db, toast]);

  // Z or Ctrl/Cmd+Z undoes the last rating.
  useEffect(() => {
    if (!last) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || isTyping(e.target) || document.querySelector('[role="dialog"]')) return;
      if (e.key.toLowerCase() !== 'z' || e.shiftKey) return;
      e.preventDefault();
      void onUndo();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [last, onUndo]);

  const undoButton = last && (
    <Button variant="ghost" size="sm" onClick={() => void onUndo()} data-testid="undo-rating">
      <Icon name="undo" size={14} />
      Undo {GRADE_LABEL[last.grade]} <kbd>Z</kbd>
    </Button>
  );

  const onMissing = useCallback(
    (id: string) =>
      setS((prev) => prev && advance({ ...prev, missing: new Set(prev.missing).add(id), now: new Date() })),
    [advance],
  );

  if (!s || !plan) return null;
  const now = s.now;

  const counts = (kind: QueueKind) =>
    (kind === 'new' ? plan.news : kind === 'learning' ? plan.learning : plan.reviews).length;
  const currentKind = current ? kindOf(current) : null;

  return (
    <div className={styles.session} data-testid="review-session">
      {s.rows.size === 0 ? (
        <div className={styles.empty} data-testid="review-empty">
          <Icon name="cards" size={32} />
          <strong>No cards yet</strong>
          <span>Complete a lesson and its cards join your reviews.</span>
          <Link to="/" className={buttonClass('primary')}>
            Find a lesson
          </Link>
        </div>
      ) : current ? (
        <>
          <div className={styles.sessionTop}>
            <QueueCounts counts={counts} current={currentKind} />
            {undoButton}
          </div>
          {/* Its own boundary: if the card's lesson can't be downloaded, the counts and panel stay and Retry works. */}
          <ContentBoundary fallback={<div className={styles.cardLoading} aria-busy="true" />}>
            <CardLoader
              key={`${current.card_id}:${turn}`}
              row={current}
              scheduler={scheduler}
              onRate={onRate}
              onMissing={onMissing}
            />
          </ContentBoundary>
        </>
      ) : plan.waitUntil ? (
        <div className={styles.empty} data-testid="review-wait">
          {undoButton}
          <Icon name="cards" size={32} />
          <strong>Next card in {formatInterval(now, plan.waitUntil)}</strong>
          <span>
            {plan.learning.length} {plan.learning.length === 1 ? 'card is' : 'cards are'} still being learned today.
            Stay here and it will come back on its own.
          </span>
        </div>
      ) : (
        <DoneForToday rows={s.rows} totals={totals} limits={limits} timeZone={timeZone} now={now} undo={undoButton} />
      )}

      <RightPanel>
        <div className={styles.panelSection}>
          <div className={styles.panelTitle}>Today</div>
          <ul className={styles.panelList}>
            <li>
              <span className={styles.countNew}>{counts('new')}</span> new
            </li>
            <li>
              <span className={styles.countLearning}>{counts('learning')}</span> learning
            </li>
            <li>
              <span className={styles.countReview}>{counts('review')}</span> to review
            </li>
            <li>{totals.reviewed} reviewed this session</li>
          </ul>
        </div>
        <div className={styles.panelSection}>
          <div className={styles.panelTitle}>Shortcuts</div>
          <ul className={styles.panelList}>
            <li>
              <kbd>Space</kbd> show answer
            </li>
            <li>
              <kbd>1</kbd>–<kbd>4</kbd> Again, Hard, Good, Easy
            </li>
            <li>
              <kbd>Space</kbd> after the answer: Good
            </li>
            <li>
              <kbd>Z</kbd> undo the last rating
            </li>
          </ul>
        </div>
      </RightPanel>
    </div>
  );
}

function QueueCounts({ counts, current }: { counts: (k: QueueKind) => number; current: QueueKind | null }) {
  return (
    <div className={styles.counts} aria-label="Cards left today" data-testid="review-counts">
      {(['new', 'learning', 'review'] as const).map((k) => (
        <span
          key={k}
          className={k === 'new' ? styles.countNew : k === 'learning' ? styles.countLearning : styles.countReview}
          data-current={current === k}
          title={k === 'new' ? 'New' : k === 'learning' ? 'Learning' : 'To review'}
        >
          {counts(k)}
        </span>
      ))}
    </div>
  );
}

interface CardLoaderProps {
  row: CardStateRow;
  scheduler: ReturnType<typeof createScheduler>;
  onRate: (row: CardStateRow, grade: Grade, durationMs: number) => Promise<void>;
  onMissing: (cardId: string) => void;
}

/** Loads the card's lesson (suspends), then shows the card. Cards whose content is gone are skipped. */
function CardLoader(props: CardLoaderProps) {
  const lesson = useLesson(lessonIdOf(props.row.card_id));
  const problem = isProblemItem(props.row.card_id);
  const card = problem ? undefined : lesson?.cards.find((c) => c.id === props.row.card_id);
  const { onMissing } = props;
  const gone = problem ? !lesson?.problem : !card;
  useEffect(() => {
    if (gone) onMissing(props.row.card_id);
  }, [gone, onMissing, props.row.card_id]);
  if (!lesson || gone) return null;
  if (problem) return <ProblemItemCard lesson={lesson} onSkip={() => onMissing(props.row.card_id)} />;
  return <ReviewCard {...props} card={card!} lesson={lesson} />;
}

/** A problem that came due: re-solve it from scratch in the workspace, which records the review. */
function ProblemItemCard({ lesson, onSkip }: { lesson: BuiltLesson; onSkip: () => void }) {
  const problem = lesson.problem!;
  const owner = useDataOwner();
  const navigate = useNavigate();
  const [preferred] = useLanguage();
  const [busy, setBusy] = useState(false);
  const start = useCallback(() => {
    if (busy) return;
    setBusy(true);
    // The workspace opens in the learner's language; reset that language's code.
    const language = problemLanguage(problem, preferred);
    void startResolve(localDb(), owner, problem.id, language, problem.starter[language]!).then(() =>
      navigate(`/lesson/${lesson.id}/code?resolve=1`),
    );
  }, [busy, owner, problem, lesson.id, navigate, preferred]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || isTyping(e.target)) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        start();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [start]);

  return (
    <article className={styles.card} data-card-id={`${lesson.id}:problem`} data-testid="problem-item">
      <div className={styles.cardMeta}>
        <span className={styles.cardType}>Problem</span>
        <Link to={`/lesson/${lesson.id}`} className={styles.cardLesson}>
          {lesson.title}
        </Link>
      </div>
      <div className={styles.problemItem}>
        <h2>{problem.title}</h2>
        <p>
          Solve it again from scratch. The editor starts from the starter code; your result sets when it comes back.
        </p>
      </div>
      <div className={styles.cardFooter}>
        <Button variant="primary" onClick={start} disabled={busy} data-testid="resolve">
          Re-solve <kbd>Enter</kbd>
        </Button>
        <Button variant="ghost" onClick={onSkip} data-testid="skip-problem">
          Skip for now
        </Button>
      </div>
    </article>
  );
}

function ReviewCard({ row, card, lesson, scheduler, onRate }: CardLoaderProps & { card: Card; lesson: BuiltLesson }) {
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [shownAt] = useState(() => performance.now());
  const ratings = useRef<HTMLDivElement>(null);

  const [preview] = useState(() => {
    const at = new Date();
    const due = scheduler.preview(rowToCard(row), at);
    return Object.fromEntries(GRADES.map((g) => [g, formatInterval(at, due[g])])) as Record<Grade, string>;
  });

  const reveal = useCallback(() => setRevealed(true), []);
  const rate = useCallback(
    (grade: Grade) => {
      if (busy) return;
      setBusy(true);
      void onRate(row, grade, performance.now() - shownAt).catch((e) => {
        console.error('saving the review failed', e);
        setBusy(false);
      });
    },
    [busy, onRate, row, shownAt],
  );

  useEffect(() => {
    if (revealed) ratings.current?.focus();
  }, [revealed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || isTyping(e.target)) return;
      if (document.querySelector('[role="dialog"]')) return;
      if (!revealed) {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          reveal();
        }
        return;
      }
      const n = Number(e.key);
      if (n >= 1 && n <= 4) {
        e.preventDefault();
        rate(n as Grade);
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        rate(Rating.Good);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [revealed, reveal, rate]);

  return (
    <article className={styles.card} data-card-id={card.id} data-revealed={revealed}>
      <div className={styles.cardMeta}>
        <span className={styles.cardType}>{CARD_TYPE_LABEL[card.type]}</span>
        <Link to={`/lesson/${lesson.id}`} className={styles.cardLesson}>
          {lesson.title}
        </Link>
        {revealed && (
          <IconButton label="Card history" onClick={() => setHistoryOpen(true)} data-testid="card-history-button">
            <Icon name="info" />
          </IconButton>
        )}
      </div>
      <Modal
        open={historyOpen}
        onOpenChange={(open) => {
          setHistoryOpen(open);
          // Give the number keys back to the rating buttons once the dialog has returned focus.
          if (!open) setTimeout(() => ratings.current?.focus(), 0);
        }}
        title="Card history"
      >
        {historyOpen && <CardHistory cardId={card.id} />}
      </Modal>
      <CardFace card={card} revealed={revealed} onReveal={reveal} />
      <div className={styles.cardFooter}>
        {!revealed ? (
          <Button variant="primary" onClick={reveal} data-testid="show-answer">
            Show answer <kbd>{revealKey(card)}</kbd>
          </Button>
        ) : (
          <div
            ref={ratings}
            tabIndex={-1}
            className={styles.ratings}
            role="group"
            aria-label="How well did you remember?"
          >
            {GRADES.map((g) => (
              <button
                key={g}
                type="button"
                className={styles.rating}
                data-grade={GRADE_LABEL[g].toLowerCase()}
                disabled={busy}
                onClick={() => rate(g)}
                data-testid={`rate-${GRADE_LABEL[g].toLowerCase()}`}
              >
                <span className={styles.ratingInterval}>{preview[g]}</span>
                <span>{GRADE_LABEL[g]}</span>
                <kbd>{g}</kbd>
              </button>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

function DoneForToday({
  rows,
  totals,
  limits,
  timeZone,
  now,
  undo,
}: {
  undo: ReactNode;
  rows: ReadonlyMap<string, CardStateRow>;
  totals: SessionTotals;
  limits: { newPerDay: number; reviewsPerDay: number };
  timeZone: string | null;
  now: Date;
}) {
  const today = localDay(now, timeZone);
  let nextDue: Date | null = null;
  let waitingNew = 0;
  let pastLimit = 0;
  for (const r of rows.values()) {
    if (kindOf(r) === 'new') {
      waitingNew++;
      continue;
    }
    const due = new Date(r.due);
    if (localDay(due, timeZone) <= today) pastLimit++;
    else if (!nextDue || due < nextDue) nextDue = due;
  }
  return (
    <div className={styles.done} data-testid="review-done">
      <SleepingCat />
      <h2>{totals.reviewed ? 'Done for today' : 'All caught up'}</h2>
      {!totals.reviewed && <p className={styles.doneLead}>Nothing is due right now.</p>}
      {totals.reviewed > 0 && (
        <ul className={styles.doneStats}>
          <li data-testid="session-reviewed">
            {totals.reviewed} {totals.reviewed === 1 ? 'review' : 'reviews'}
          </li>
          <li>{totals.reviewed - totals.again} remembered</li>
          <li data-testid="session-xp">+{totals.xp} XP</li>
        </ul>
      )}
      <ul className={styles.doneNotes}>
        {nextDue && <li>Next review in {formatInterval(now, nextDue)}.</li>}
        {waitingNew > 0 && (
          <li>
            {waitingNew} new {waitingNew === 1 ? 'card is' : 'cards are'} waiting: the limit is {limits.newPerDay} a
            day.
          </li>
        )}
        {pastLimit > 0 && (
          <li>
            {pastLimit} more {pastLimit === 1 ? 'review is' : 'reviews are'} due, past today's limit of{' '}
            {limits.reviewsPerDay}.
          </li>
        )}
      </ul>
      <div className={styles.actions}>
        <Link to="/" className={buttonClass('primary')}>
          Back to Today
        </Link>
        {undo}
      </div>
    </div>
  );
}
