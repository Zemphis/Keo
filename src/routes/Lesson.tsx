import { useParams } from 'react-router';
import { RightPanel } from '../app/RightPanel';
import { isGuestLesson } from '../auth/access';
import { useAuth } from '../auth/auth';
import { SignInGate } from '../auth/SignInGate';
import { MarkdownNote } from '../components/Markdown';
import { findInTracks, useCurriculum, useLesson } from '../content/client';
import NotFound from './NotFound';
import styles from './Page.module.css';

/** Headings of a Markdown note, for the outline panel. */
function outline(notes: string): string[] {
  return [...notes.matchAll(/^##\s+(.+)$/gm)].map((m) => m[1]);
}

function LessonBody({ lessonId }: { lessonId: string }) {
  const lesson = useLesson(lessonId);
  if (!lesson) return <NotFound />;
  const headings = outline(lesson.notes);
  return (
    <>
      <MarkdownNote source={lesson.notes} />
      <RightPanel>
        <div className={styles.outline}>
          <div className={styles.outlineTitle}>Outline</div>
          {headings.length ? (
            <ul>
              {headings.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          ) : (
            <p className={styles.settingHint}>No sections.</p>
          )}
        </div>
      </RightPanel>
    </>
  );
}

/** Learn step: the lesson's concept note. Drills and the problem arrive with the lesson player (Phase 4). */
export default function Lesson() {
  const { lessonId = '' } = useParams();
  const { state } = useAuth();
  const tracks = useCurriculum();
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
      {/* Notes start with their own # title; key resets the body when moving between lessons. */}
      <LessonBody key={lessonId} lessonId={lessonId} />
    </article>
  );
}
