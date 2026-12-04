// Small cat touches that echo the logo (see ROADMAP step 39). Keep them rare:
// at most one per screen, never in errors or while the learner is answering.
import styles from './Cat.module.css';

// The logo's mouth colours, used for the sleeping cat's closed eyes.
const LOGO_BLUE = '#00aeef';
const LOGO_YELLOW = '#fdb71a';

/** A curled-up, sleeping cat for "all caught up" states. Decorative. */
export function SleepingCat({ width = 128 }: { width?: number }) {
  return (
    <svg
      className={styles.sleepingCat}
      width={width}
      height={(width * 80) / 128}
      viewBox="0 0 128 80"
      fill="none"
      stroke="currentColor"
      strokeWidth={3.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      data-testid="sleeping-cat"
    >
      {/* Body: a loaf with the tail wrapped round the front */}
      <path d="M28 68c0-22 16-36 40-36s40 14 40 32v4" />
      <path d="M108 68c4-8 0-16-8-16" />
      <path d="M12 70h104" className={styles.ground} />
      {/* Head, drawn over the body */}
      <path
        d="M22 68c-6 0-10-5-10-12 0-6 2-10 5-13l-1-13 10 7c2-1 5-1 7 0l10-7-1 13c3 3 5 7 5 13 0 7-4 12-10 12z"
        fill="var(--bg)"
      />
      {/* Closed eyes: the logo's mouth curves, upside down */}
      <path d="M19 53q3 3 6 0" stroke={LOGO_BLUE} strokeWidth={3} />
      <path d="M33 53q3 3 6 0" stroke={LOGO_YELLOW} strokeWidth={3} />
      {/* Nose: the logo's arch, small */}
      <path d="M27 60l2-2.5 2 2.5z" fill="currentColor" strokeWidth={1.5} />
      {/* Whiskers */}
      <path d="M17 61 6 59M17 64 7 66M41 61l11-2M41 64l10 2" strokeWidth={2} />
      {/* Zzz */}
      <g className={styles.zzz} strokeWidth={2.5}>
        <path d="M52 20h7l-7 8h7" />
        <path d="M64 8h5l-5 6h5" strokeWidth={2} />
      </g>
    </svg>
  );
}

/** A paw print. `stamped` plays a one-off "stamp" animation (lesson completion). Decorative. */
export function PawPrint({ size = 32, stamped = false }: { size?: number; stamped?: boolean }) {
  return (
    <svg
      className={stamped ? styles.stamp : undefined}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      data-testid="paw-print"
    >
      <path d="M12 12.5c-3.2 0-6 2.8-6 5.4 0 1.7 1.3 2.6 2.9 2.6 1.3 0 2-.7 3.1-.7s1.8.7 3.1.7c1.6 0 2.9-.9 2.9-2.6 0-2.6-2.8-5.4-6-5.4z" />
      <ellipse cx="5.2" cy="10.6" rx="2" ry="2.5" transform="rotate(-20 5.2 10.6)" />
      <ellipse cx="9.2" cy="6" rx="2.1" ry="2.7" transform="rotate(-8 9.2 6)" />
      <ellipse cx="14.8" cy="6" rx="2.1" ry="2.7" transform="rotate(8 14.8 6)" />
      <ellipse cx="18.8" cy="10.6" rx="2" ry="2.5" transform="rotate(20 18.8 10.6)" />
    </svg>
  );
}
