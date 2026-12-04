import { lazy, Suspense } from 'react';
import styles from './CodeEditor.module.css';

export interface CodeEditorProps {
  value: string;
  onChange?: (value: string) => void;
  /** Ctrl/Cmd+Enter. */
  onSubmit?: () => void;
  readOnly?: boolean;
  autoFocus?: boolean;
  /** Accessible name for the editing area. */
  label: string;
  minHeight?: string;
}

// CodeMirror is only downloaded when an editor is first shown.
const CodeEditorImpl = lazy(() => import('./CodeEditor'));

export function CodeEditor(props: CodeEditorProps) {
  return (
    <Suspense fallback={<div className={styles.loading} style={{ minHeight: props.minHeight ?? '120px' }} />}>
      <CodeEditorImpl {...props} />
    </Suspense>
  );
}
