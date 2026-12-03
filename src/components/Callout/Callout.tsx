import type { ReactNode } from 'react';
import { Icon, type IconName } from '../Icon/Icon';
import { calloutTone, defaultCalloutTitle, type CalloutTone } from './calloutTypes';
import styles from './Callout.module.css';

const ICON: Record<CalloutTone, IconName> = {
  note: 'info',
  tip: 'flame',
  success: 'check',
  question: 'info',
  warning: 'alert',
  danger: 'alert',
  example: 'code',
  quote: 'file',
};

export interface CalloutProps {
  /** Callout type as written in Markdown (`tip`, `warning`, aliases allowed). */
  type: string;
  title?: ReactNode;
  /** `open`/`closed` makes the callout foldable, starting in that state. */
  fold?: 'open' | 'closed';
  children?: ReactNode;
}

export function Callout({ type, title, fold, children }: CalloutProps) {
  const tone = calloutTone(type);
  const heading = (
    <>
      <Icon name={ICON[tone]} className={styles.icon} />
      <span className={styles.title}>{title ?? defaultCalloutTitle(type)}</span>
      {fold && <Icon name="chevronRight" className={styles.chevron} />}
    </>
  );
  const body = children ? <div className={styles.body}>{children}</div> : null;

  if (fold) {
    return (
      <details className={`${styles.callout} ${styles[tone]}`} data-callout={type} open={fold === 'open'}>
        <summary className={styles.heading}>{heading}</summary>
        {body}
      </details>
    );
  }
  return (
    <div className={`${styles.callout} ${styles[tone]}`} data-callout={type}>
      <div className={styles.heading}>{heading}</div>
      {body}
    </div>
  );
}
