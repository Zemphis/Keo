import { useParams } from 'react-router';
import { isGuestLesson } from '../auth/access';
import { useAuth } from '../auth/auth';
import { SignInGate } from '../auth/SignInGate';
import { findInTracks, useLesson } from '../content/client';
import type { Track, Unit } from '../data/types';
import { LessonPlayer } from '../lesson/LessonPlayer';
import { useTracks } from '../progress/hooks';
import NotFound from './NotFound';
import styles from './Page.module.css';

function LessonBody({ lessonId, tracks, unit }: { lessonId: string; tracks: Track[]; unit: Unit }) {
  const lesson = useLesson(lessonId);
  if (!lesson) return <NotFound />;
  return <LessonPlayer lesson={lesson} tracks={tracks} unit={unit} />;
}

/** A lesson: Learn (the concept note) → Drill, then Code for coding lessons once the workspace exists (Phase 6). */
export default function Lesson() {
  const { lessonId = '' } = useParams();
  const { state } = useAuth();
  const tracks = useTracks();
  const found = findInTracks(tracks, lessonId);
  if (!found) return <NotFound />;
  if (state.status === 'guest' && !isGuestLesson(lessonId, tracks))
    return (
      <article className={`${styles.page} ${styles.reading}`}>
        <SignInGate title={found.lesson.title} />
      </article>
    );

  return (
    <article className={`${styles.page} ${styles.reading}`}>
      <div className={styles.breadcrumb}>
        <span>{found.track.title}</span>›<span>{found.unit.title}</span>
      </div>
      {/* Notes start with their own # title; key resets the player when moving between lessons. */}
      <LessonBody key={lessonId} lessonId={lessonId} tracks={tracks} unit={found.unit} />
    </article>
  );
}
