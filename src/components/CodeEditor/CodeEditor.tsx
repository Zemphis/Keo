import { cpp } from '@codemirror/lang-cpp';
import { python } from '@codemirror/lang-python';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { lintGutter, setDiagnostics, type Diagnostic } from '@codemirror/lint';
import { tags as t } from '@lezer/highlight';
import CodeMirror, { EditorSelection, EditorView, keymap, Prec, type ReactCodeMirrorRef } from '@uiw/react-codemirror';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { CodeEditorProps, EditorDiagnostic } from './index';
import styles from './CodeEditor.module.css';

// The editor's look comes entirely from the app's tokens (src/styles/tokens.css), so it follows the theme without
// remounting and its syntax colors are the AA-checked --syn-* ones (scripts/a11y/contrast.test.ts).
const base = EditorView.theme({
  '&': { fontSize: '14px', color: 'var(--text)', backgroundColor: 'var(--code-bg)' },
  '.cm-content, .cm-gutter': { fontFamily: 'var(--font-mono)' },
  '.cm-content': { caretColor: 'var(--accent)' },
  '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--accent)' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
    backgroundColor: 'var(--accent-muted) !important',
  },
  '.cm-gutters': {
    backgroundColor: 'var(--code-bg)',
    color: 'var(--text-faint)',
    borderRight: '1px solid var(--border)',
  },
  '.cm-activeLine': { backgroundColor: 'var(--bg-hover)' },
  '.cm-activeLineGutter': { backgroundColor: 'var(--bg-hover)', color: 'var(--text-muted)' },
  '&.cm-focused .cm-matchingBracket': {
    backgroundColor: 'var(--bg-active)',
    outline: '1px solid var(--border-strong)',
  },
  '.cm-tooltip': { backgroundColor: 'var(--bg-raised)', color: 'var(--text)', border: '1px solid var(--border)' },
  '&.cm-focused': { outline: 'none' },
  '.cm-tooltip-lint': { fontFamily: 'var(--font-mono)', fontSize: '12px' },
});

const highlight = syntaxHighlighting(
  HighlightStyle.define([
    {
      tag: [t.keyword, t.controlKeyword, t.operatorKeyword, t.modifier, t.definitionKeyword],
      color: 'var(--syn-keyword)',
    },
    { tag: [t.string, t.special(t.string), t.character, t.regexp], color: 'var(--syn-string)' },
    { tag: [t.number, t.bool, t.null, t.atom], color: 'var(--syn-number)' },
    { tag: [t.comment, t.lineComment, t.blockComment, t.docComment], color: 'var(--syn-comment)', fontStyle: 'italic' },
    { tag: [t.function(t.variableName), t.function(t.propertyName), t.macroName], color: 'var(--syn-function)' },
    { tag: [t.typeName, t.className, t.namespace, t.standard(t.typeName)], color: 'var(--syn-type)' },
    { tag: [t.processingInstruction, t.meta, t.annotation], color: 'var(--syn-meta)' },
    { tag: t.invalid, color: 'var(--danger)' },
  ]),
);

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
      highlight,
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
      theme="none"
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
