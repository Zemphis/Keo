import { lazy, Suspense } from 'react';
import type { ClozeMode } from './remarkCloze';
import styles from './Note.module.css';

export interface MarkdownNoteProps {
  source: string;
  className?: string;
  /** For cloze cards: hide or show `{{deletions}}`. */
  cloze?: ClozeMode;
}

// The Markdown + KaTeX stack is only downloaded when a note is first shown.
const MarkdownNoteImpl = lazy(() => import('./MarkdownNote'));

export function MarkdownNote({ source, className, cloze }: MarkdownNoteProps) {
  return (
    <Suspense fallback={<div className={`${styles.note} ${className ?? ''}`} aria-busy="true" />}>
      <MarkdownNoteImpl source={source} className={className} cloze={cloze} />
    </Suspense>
  );
}
