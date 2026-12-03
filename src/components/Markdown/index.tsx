import { lazy, Suspense } from 'react';
import styles from './Note.module.css';

// The Markdown + KaTeX stack is only downloaded when a note is first shown.
const MarkdownNoteImpl = lazy(() => import('./MarkdownNote'));

export function MarkdownNote({ source }: { source: string }) {
  return (
    <Suspense fallback={<div className={styles.note} aria-busy="true" />}>
      <MarkdownNoteImpl source={source} />
    </Suspense>
  );
}
