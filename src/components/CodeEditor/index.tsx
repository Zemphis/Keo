import { lazy, Suspense } from 'react';
import type { Language } from '../../content/language';
import styles from './CodeEditor.module.css';

/** A problem to underline in the code (1-based line and column). */
export interface EditorDiagnostic {
  line: number;
  column: number | null;
  severity: 'error' | 'warning';
  message: string;
}

/** Things a parent can do to the editor once it has loaded. */
export interface CodeEditorHandle {
  /** Puts the cursor at a line (and column) and focuses the editor. */
  goTo(line: number, column?: number | null): void;
  focus(): void;
}

export interface CodeEditorProps {
  value: string;
  onChange?: (value: string) => void;
  /** Ctrl/Cmd+Enter. */
  onSubmit?: () => void;
  /** More shortcuts, in CodeMirror key syntax (e.g. 'Mod-Shift-Enter'). They take priority over the defaults. */
  keys?: { key: string; run: () => void }[];
  readOnly?: boolean;
  autoFocus?: boolean;
  /** Syntax highlighting. Default C++. */
  language?: Language;
  /** Accessible name for the editing area. */
  label: string;
  minHeight?: string;
  /** Fixed height, e.g. '100%' to fill the parent. */
  height?: string;
  /** Underlined in the code with the message on hover; replaced whenever this changes. */
  diagnostics?: EditorDiagnostic[];
  /** Receives the handle once the editor has loaded. */
  handle?: (h: CodeEditorHandle | null) => void;
  className?: string;
}

// CodeMirror is only downloaded when an editor is first shown.
const CodeEditorImpl = lazy(() => import('./CodeEditor'));

export function CodeEditor(props: CodeEditorProps) {
  return (
    <Suspense
      fallback={
        <div
          className={`${styles.loading} ${props.className ?? ''}`}
          style={{ minHeight: props.minHeight ?? '120px', height: props.height }}
        />
      }
    >
      <CodeEditorImpl {...props} />
    </Suspense>
  );
}
