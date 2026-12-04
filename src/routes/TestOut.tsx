import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { isGuestLesson } from '../auth/access';
import { useAuth } from '../auth/auth';
import { SignInGate } from '../auth/SignInGate';
import { Button } from '../components/Button/Button';
import { buttonClass } from '../components/Button/buttonClass';
import { Icon } from '../components/Icon/Icon';
import { useLessons } from '../content/client';
import type { LessonSummary, Track, Unit } from '../data/types';
import { localDb } from '../db/localDb';
import { useDataOwner } from '../db/owner';
import { DrillCard } from '../lesson/drills/DrillCard';
import { hashString } from '../lesson/grading';
import { XP } from '../lesson/session';
import { allowedMisses, pickQuestions, PASS_RATE, PER_LESSON } from '../lesson/testOut';
import styles from '../lesson/Lesson.module.css';
import { useLessonProgressMap, useTimeZone, useTracks } from '../progress/hooks';
import { completeLessons } from '../progress/lessonProgress';
import NotFound from './NotFound';
import page from './Page.module.css';

type Phase =
  { name: 'intro' } | { name: 'quiz' } | { name: 'passed'; lessons: number; xp: number } | { name: 'failed' };

const newSeed = () => Math.floor(Math.random() * 2 ** 31);

function findUnit(tracks: Track[], unitId: string): { track: Track; unit: Unit } | null {
  for (const track of tracks) for (const unit of track.units) if (unit.id === unitId) return { track, unit };
  return null;
}

/** `remaining`: the unit's unfinished lessons when the page opened, fixed for the whole quiz. */
function Quiz({ unit, remaining }: { unit: Unit; remaining: LessonSummary[] }) {
  const owner = useDataOwner();
  const timeZone = useTimeZone();
  const lessons = useLessons(remaining.map((l) => l.id));
  const [seed, setSeed] = useState(newSeed);
  const questions = useMemo(() => pickQuestions(lessons, seed), [lessons, seed]);
  const [phase, setPhase] = useState<Phase>({ name: 'intro' });
  const [index, setIndex] = useState(0);
  const [misses, setMisses] = useState(0);

  const allowed = allowedMisses(questions.length);

  const pass = async () => {
    const results = await completeLessons(
      localDb(),
      owner,
      lessons.map((lesson) => ({ lesson, xp: XP.testOut })),
      { now: new Date(), timeZone },
    );
    const done = results.filter((r) => r.firstTime);
    setPhase({ name: 'passed', lessons: done.length, xp: done.reduce((n, r) => n + r.xp, 0) });
  };

  const onDone = (correct: boolean) => {
    const m = misses + (correct ? 0 : 1);
    setMisses(m);
    // Stop as soon as passing is out of reach.
    if (m > allowed) return setPhase({ name: 'failed' });
    if (index + 1 >= questions.length) return void pass();
    setIndex(index + 1);
  };

  if (phase.name === 'passed')
    return (
      <div className={styles.done} data-testid="test-out-passed">
        <Icon name="check" size={32} className={styles.doneIcon} />
        <h2>You tested out of {unit.title}</h2>
        <ul className={styles.doneStats}>
          <li>+{phase.xp} XP</li>
          <li>
            {phase.lessons === 1 ? '1 lesson' : `${phase.lessons} lessons`} marked done;{' '}
            {phase.lessons === 1 ? 'its' : 'their'} cards joined your reviews
          </li>
        </ul>
        <div className={styles.actions}>
          <Link to="/" className={buttonClass('primary')}>
            Back to Today
          </Link>
        </div>
      </div>
    );

  if (phase.name === 'failed')
    return (
      <div className={styles.done} data-testid="test-out-failed">
        <h2>Not this time</h2>
        <p className={styles.panelText}>
          You need {Math.round(PASS_RATE * 100)}% right to test out. Working through the lessons is the quickest way
          there.
        </p>
        <div className={styles.actions}>
          <Button
            onClick={() => {
              setSeed(newSeed()); // a fresh draw, since the learner has now seen these answers
              setIndex(0);
              setMisses(0);
              setPhase({ name: 'intro' });
            }}
          >
            Try again
          </Button>
          {remaining[0] && (
            <Link to={`/lesson/${remaining[0].id}`} className={buttonClass('primary')}>
              Start {remaining[0].title}
            </Link>
          )}
        </div>
      </div>
    );

  if (phase.name === 'intro')
    return (
      <div className={styles.intro}>
        {questions.length === 0 ? (
          <p className={styles.panelText}>These lessons have no drills to quiz you on yet.</p>
        ) : (
          <>
            <p>Already know this material? Answer a short quiz to skip ahead.</p>
            <ul>
              <li>
                {questions.length} {questions.length === 1 ? 'question' : 'questions'}, up to {PER_LESSON} from each
                lesson you haven&apos;t finished ({remaining.map((l) => l.title).join(', ')}).
              </li>
              <li>
                Get {Math.round(PASS_RATE * 100)}% right first try (
                {allowed === 0 ? 'no mistakes' : `at most ${allowed} ${allowed === 1 ? 'mistake' : 'mistakes'}`}).
              </li>
              <li>
                Pass and those lessons are marked done for {XP.testOut} XP each, and their cards join your reviews.
              </li>
            </ul>
            <div className={styles.actions}>
              <Button variant="primary" onClick={() => setPhase({ name: 'quiz' })} data-testid="start-test-out">
                Start quiz
              </Button>
            </div>
          </>
        )}
      </div>
    );

  const q = questions[index];
  return (
    <>
      <div className={styles.drillHeader}>
        <div
          className={styles.progressBar}
          role="progressbar"
          aria-label="Questions answered"
          aria-valuemin={0}
          aria-valuemax={questions.length}
          aria-valuenow={index}
        >
          <span style={{ width: `${(index / questions.length) * 100}%` }} />
        </div>
        <span className={styles.progressText}>
          {index + 1}/{questions.length} · {misses}/{allowed} mistakes
        </span>
      </div>
      <DrillCard key={index} drill={q.drill} seed={hashString(q.drill.id) + seed} onDone={onDone} />
    </>
  );
}

/** Test out of a unit: pass a quiz drawn from its unfinished lessons to mark them done. */
export default function TestOut() {
  const { unitId = '' } = useParams();
  const { state } = useAuth();
  const tracks = useTracks();
  const found = findUnit(tracks, unitId);
  if (!found) return <NotFound />;
  const { track, unit } = found;
  if (state.status === 'guest' && !unit.lessons.every((l) => isGuestLesson(l.id, tracks)))
    return (
      <article className={`${page.page} ${page.reading}`}>
        <SignInGate title={unit.title} />
      </article>
    );

  return <TestOutPage key={unit.id} track={track} unit={unit} />;
}

function TestOutPage({ track, unit }: { track: Track; unit: Unit }) {
  const loaded = useLessonProgressMap() !== null;
  // Fixed once progress has loaded, so finishing lessons (or passing) doesn't change the quiz under the learner.
  const [remaining, setRemaining] = useState<LessonSummary[] | null>(null);
  if (loaded && remaining === null) setRemaining(unit.lessons.filter((l) => l.status !== 'done'));
  if (!remaining) return null;
  return (
    <article className={`${page.page} ${page.reading}`}>
      <div className={page.breadcrumb}>
        <span>{track.title}</span>›<span>{unit.title}</span>
      </div>
      <h1 className={page.title}>Test out of {unit.title}</h1>
      {remaining.length === 0 ? (
        <p className={styles.panelText}>You&apos;ve finished every lesson in this unit.</p>
      ) : (
        <Quiz unit={unit} remaining={remaining} />
      )}
    </article>
  );
}
