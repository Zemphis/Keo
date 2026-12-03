import type { ReactNode } from 'react';
import { clampProgress } from './clampProgress';
import styles from './ProgressRing.module.css';

export interface ProgressRingProps {
  /** Progress from 0 to 1; values outside are clamped. */
  value: number;
  size?: number;
  stroke?: number;
  tone?: 'accent' | 'teal';
  label: string;
  /** Text in the middle of the ring; omit for a bare ring. */
  children?: ReactNode;
}

export function ProgressRing({ value, size = 40, stroke = 4, tone = 'accent', label, children }: ProgressRingProps) {
  const v = clampProgress(value);
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const complete = v >= 1;
  return (
    <span
      className={styles.ring}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className={styles.track} cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} fill="none" />
        <circle
          className={`${styles.bar} ${complete ? styles.teal : styles[tone]}`}
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - v)}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      {children !== undefined && <span className={styles.center}>{children}</span>}
    </span>
  );
}
