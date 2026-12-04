import { lazy, Suspense } from 'react';
import styles from './Note.module.css';

// The Markdown + KaTeX stack is only downloaded when a note is first shown.
const MarkdownNoteImpl = lazy(() => import('./MarkdownNote'));

export function MarkdownNote({ source, className }: { source: string; className?: string }) {
  return (
    <Suspense fallback={<div className={`${styles.note} ${className ?? ''}`} aria-busy="true" />}>
      <MarkdownNoteImpl source={source} className={className} />
    </Suspense>
  );
}
