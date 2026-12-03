import { useEffect, useState } from 'react';
import { highlight } from './highlighter';
import styles from './Note.module.css';

export function CodeBlock({ code, lang }: { code: string; lang?: string }) {
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    highlight(code, lang).then(
      (out) => !cancelled && setHtml(out),
      () => {}, // Highlighting is cosmetic: keep the plain block on failure.
    );
    return () => {
      cancelled = true;
    };
  }, [code, lang]);

  return (
    <div className={styles.codeBlock} data-lang={lang} data-highlighted={html ? 'true' : 'false'}>
      {lang && <span className={styles.codeLang}>{lang}</span>}
      {html ? (
        // Shiki escapes the code; the markup is spans with color variables only.
        <div dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <pre>
          <code>{code}</code>
        </pre>
      )}
    </div>
  );
}
