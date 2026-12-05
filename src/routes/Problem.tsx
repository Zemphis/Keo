import { useParams } from 'react-router';
import { isGuestLesson } from '../auth/access';
import { useAuth } from '../auth/auth';
import { SignInGate } from '../auth/SignInGate';
import { findInTracks, useLesson } from '../content/client';
import type { BuiltLesson, BuiltProblem } from '../content/schema';
import { useDataOwner } from '../db/owner';
import { ProblemWorkspace } from '../problem/ProblemWorkspace';
import { useTracks } from '../progress/hooks';
import NotFound from './NotFound';
import styles from './Page.module.css';

function Body({ lessonId }: { lessonId: string }) {
  const lesson = useLesson(lessonId);
  const owner = useDataOwner();
  if (!lesson?.problem) return <NotFound />;
  // Keyed by owner: signing in or out starts again from that owner's saved code.
  return <ProblemWorkspace key={`${owner}:${lessonId}`} lesson={lesson as BuiltLesson & { problem: BuiltProblem }} />;
}

/** The Code step of a coding lesson: /lesson/:lessonId/code. Loaded on demand with the editor and runner code. */
export default function Problem() {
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
  return <Body lessonId={lessonId} />;
}
