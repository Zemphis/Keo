import { useParams } from 'react-router';
import { RightPanel } from '../app/RightPanel';
import { MarkdownNote } from '../components/Markdown';
import { findLesson, getLessonContent } from '../data/curriculum.mock';
import NotFound from './NotFound';
import styles from './Page.module.css';

/** Headings of a Markdown note, for the outline panel. */
function outline(notes: string): string[] {
  return [...notes.matchAll(/^##\s+(.+)$/gm)].map((m) => m[1]);
}

export default function Lesson() {
  const { lessonId = '' } = useParams();
  const found = findLesson(lessonId);
  const content = getLessonContent(lessonId);
  if (!found || !content) return <NotFound />;

  const headings = outline(content.notes);
  return (
    <article className={`${styles.page} ${styles.reading}`}>
      <div className={styles.breadcrumb}>
        <span>{found.track.title}</span>›<span>{found.unit.title}</span>
      </div>
      <MarkdownNote source={content.notes} />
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
    </article>
  );
}
