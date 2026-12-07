import { cpp } from '@codemirror/lang-cpp';
import { python } from '@codemirror/lang-python';
import { lintGutter, setDiagnostics, type Diagnostic } from '@codemirror/lint';
import CodeMirror, { EditorSelection, EditorView, keymap, Prec, type ReactCodeMirrorRef } from '@uiw/react-codemirror';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useTheme } from '../../theme/theme';
import type { CodeEditorProps, EditorDiagnostic } from './index';
import styles from './CodeEditor.module.css';

const base = EditorView.theme({
  '&': { fontSize: '14px', backgroundColor: 'var(--code-bg)' },
  '.cm-content, .cm-gutter': { fontFamily: 'var(--font-mono)' },
  '.cm-gutters': { backgroundColor: 'var(--code-bg)', borderRight: '1px solid var(--border)' },
  '&.cm-focused': { outline: 'none' },
  '.cm-tooltip-lint': { fontFamily: 'var(--font-mono)', fontSize: '12px' },
});

/** Converts line/column diagnostics into CodeMirror ranges: the rest of the word at the column, or the whole line. */
function toRanges(view: EditorView, list: EditorDiagnostic[]): Diagnostic[] {
  const doc = view.state.doc;
  return list
    .filter((d) => d.line >= 1 && d.line <= doc.lines)
    .map((d) => {
      const line = doc.line(d.line);
      const from = d.column ? Math.min(line.to, line.from + d.column - 1) : line.from;
      const word = /^[\w]+/.exec(doc.sliceString(from, line.to))?.[0].length ?? 0;
      const to = d.column ? Math.max(from + Math.max(word, 1), from) : line.to;
      return { from, to: Math.min(to, line.to), severity: d.severity, message: d.message };
    });
}

type Latest = () => Pick<CodeEditorProps, 'onSubmit' | 'keys'>;

/** The editor's own shortcuts. Handlers call `latest` when a key is pressed, so they never go stale. */
function shortcuts(latest: Latest, hasSubmit: boolean, keySpec: string) {
  const bindings = keySpec
    .split('|')
    .filter(Boolean)
    .map((key) => ({
      key,
      run: () => {
        latest()
          .keys?.find((k) => k.key === key)
          ?.run();
        return true;
      },
    }));
  if (hasSubmit)
    bindings.unshift({
      key: 'Mod-Enter',
      run: () => {
        latest().onSubmit?.();
        return true;
      },
    });
  return Prec.highest(keymap.of(bindings));
}

/** CodeMirror with C++ or Python highlighting, themed to match the app. Loaded lazily through ./index. */
export default function CodeEditor({
  value,
  onChange,
  onSubmit,
  keys,
  readOnly,
  autoFocus,
  language = 'cpp',
  label,
  minHeight = '120px',
  height,
  diagnostics,
  handle,
  className,
}: CodeEditorProps) {
  const { theme } = useTheme();
  const ref = useRef<ReactCodeMirrorRef>(null);
  // Keep the latest callbacks without rebuilding the extensions (which would reset the editor's state).
  const latest = useRef({ onSubmit, keys });
  useEffect(() => {
    latest.current = { onSubmit, keys };
  }, [onSubmit, keys]);
  const getLatest = useCallback(() => latest.current, []);
  const keySpec = (keys ?? []).map((k) => k.key).join('|');
  const hasSubmit = !!onSubmit;
  const hasDiagnostics = !!diagnostics;
  const extensions = useMemo(
    () => [
      language === 'python' ? python() : cpp(),
      base,
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({ 'aria-label': label }),
      ...(hasDiagnostics ? [lintGutter()] : []),
      // The handlers call getLatest on a key press, never during render.
      // eslint-disable-next-line react/refs
      shortcuts(getLatest, hasSubmit, keySpec),
    ],
    [language, label, hasSubmit, keySpec, hasDiagnostics, getLatest],
  );

  // Diagnostics are pushed into the editor whenever they change; CodeMirror moves them along with later edits.
  useEffect(() => {
    const view = ref.current?.view;
    if (!view || !diagnostics) return;
    view.dispatch(setDiagnostics(view.state, toRanges(view, diagnostics)));
  }, [diagnostics]);

  useEffect(() => {
    if (!handle) return;
    handle({
      goTo(line, column) {
        const view = ref.current?.view;
        if (!view) return;
        const doc = view.state.doc;
        const l = doc.line(Math.max(1, Math.min(line, doc.lines)));
        const pos = Math.min(l.to, l.from + Math.max(0, (column ?? 1) - 1));
        view.dispatch({ selection: EditorSelection.cursor(pos), scrollIntoView: true });
        view.focus();
      },
      focus() {
        ref.current?.view?.focus();
      },
    });
    return () => handle(null);
  }, [handle]);

  return (
    <CodeMirror
      ref={ref}
      className={`${styles.editor} ${className ?? ''}`}
      value={value}
      onChange={onChange}
      extensions={extensions}
      theme={theme}
      readOnly={readOnly}
      editable={!readOnly}
      autoFocus={autoFocus}
      minHeight={minHeight}
      height={height}
      basicSetup={{ foldGutter: false, highlightActiveLine: !readOnly, autocompletion: false, searchKeymap: false }}
      indentWithTab={false}
    />
  );
}
