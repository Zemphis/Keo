import 'katex/dist/katex.min.css';
import { isValidElement, useMemo, type ComponentProps, type ReactElement, type ReactNode } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import { Link } from 'react-router';
import { Callout } from '../Callout/Callout';
import { CodeBlock } from './CodeBlock';
import { remarkCallouts } from './remarkCallouts';
import { remarkCloze } from './remarkCloze';
import type { MarkdownNoteProps } from './index';
import styles from './Note.module.css';

type AsideProps = ComponentProps<'aside'> & {
  'data-callout'?: string;
  'data-fold'?: 'open' | 'closed';
  'data-title'?: string;
};

const components: Components = {
  // GFM task lists render read-only checkboxes; give them a name (WCAG 4.1.2).
  input: ({ node: _node, ...props }) =>
    props.type === 'checkbox' ? (
      <input {...props} aria-label={props.checked ? 'Done' : 'Not done'} />
    ) : (
      <input {...props} />
    ),
  aside: ({ node: _node, ...props }) => {
    const p = props as AsideProps;
    if (!p['data-callout']) return <aside {...props} />;
    return (
      <Callout type={p['data-callout']} fold={p['data-fold']} title={p['data-title']}>
        {p.children}
      </Callout>
    );
  },
  pre: ({ children }) => {
    const code = isValidElement(children)
      ? (children as ReactElement<{ className?: string; children?: ReactNode }>)
      : null;
    const lang = /language-([\w+-]+)/.exec(code?.props.className ?? '')?.[1];
    const text = String(code?.props.children ?? '').replace(/\n$/, '');
    return <CodeBlock code={text} lang={lang} />;
  },
  a: ({ node: _node, href = '', ...props }) =>
    href.startsWith('/') ? (
      <Link to={href} {...props} />
    ) : (
      <a href={href} target="_blank" rel="noreferrer noopener" {...props} />
    ),
  table: ({ node: _node, ...props }) => (
    <div className={styles.tableWrap}>
      <table {...props} />
    </div>
  ),
};

/** Renders a lesson note like Obsidian's reading view: GFM, math, callouts and highlighted code. */
export default function MarkdownNote({ source, className, cloze }: MarkdownNoteProps) {
  const remarkPlugins = useMemo(
    () => [remarkGfm, remarkMath, remarkCallouts, ...(cloze ? [remarkCloze(cloze)] : [])],
    [cloze],
  );
  return (
    <div className={className ? `${styles.note} ${className}` : styles.note}>
      <ReactMarkdown remarkPlugins={remarkPlugins} rehypePlugins={[rehypeKatex]} components={components}>
        {source}
      </ReactMarkdown>
    </div>
  );
}
