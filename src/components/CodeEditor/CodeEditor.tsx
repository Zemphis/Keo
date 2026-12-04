import { cpp } from '@codemirror/lang-cpp';
import CodeMirror, { EditorView, keymap, Prec } from '@uiw/react-codemirror';
import { useMemo } from 'react';
import { useTheme } from '../../theme/theme';
import type { CodeEditorProps } from './index';
import styles from './CodeEditor.module.css';

const base = EditorView.theme({
  '&': { fontSize: '14px', backgroundColor: 'var(--code-bg)' },
  '.cm-content, .cm-gutter': { fontFamily: 'var(--font-mono)' },
  '.cm-gutters': { backgroundColor: 'var(--code-bg)', borderRight: '1px solid var(--border)' },
  '&.cm-focused': { outline: 'none' },
});

/** CodeMirror with C++ highlighting, themed to match the app. Loaded lazily through ./index. */
export default function CodeEditor({
  value,
  onChange,
  onSubmit,
  readOnly,
  autoFocus,
  label,
  minHeight = '120px',
}: CodeEditorProps) {
  const { theme } = useTheme();
  const extensions = useMemo(
    () => [
      cpp(),
      base,
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({ 'aria-label': label }),
      ...(onSubmit
        ? [
            Prec.highest(
              keymap.of([
                {
                  key: 'Mod-Enter',
                  run: () => {
                    onSubmit();
                    return true;
                  },
                },
              ]),
            ),
          ]
        : []),
    ],
    [label, onSubmit],
  );
  return (
    <CodeMirror
      className={styles.editor}
      value={value}
      onChange={onChange}
      extensions={extensions}
      theme={theme}
      readOnly={readOnly}
      editable={!readOnly}
      autoFocus={autoFocus}
      minHeight={minHeight}
      basicSetup={{ foldGutter: false, highlightActiveLine: !readOnly, autocompletion: false, searchKeymap: false }}
      indentWithTab={false}
    />
  );
}
