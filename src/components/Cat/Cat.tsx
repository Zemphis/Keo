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

/**
 * The logo's face, small: nose, mouth and whiskers that twitch now and then. Shown while a code runtime downloads.
 * Decorative; still under reduced motion.
 */
export function Whiskers({ size = 28 }: { size?: number }) {
  return (
    <svg
      className={styles.whiskers}
      width={size}
      height={(size * 20) / 32}
      viewBox="0 0 32 20"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      data-testid="whiskers"
    >
      {/* Nose: the logo's arch */}
      <path d="M14 7.5 16 5l2 2.5z" fill="currentColor" strokeWidth={1.2} />
      {/* Mouth: the logo's two curves */}
      <path d="M12.6 10.5a1.7 1.7 0 0 0 3.4 0" stroke={LOGO_BLUE} strokeWidth={1.6} />
      <path d="M16 10.5a1.7 1.7 0 0 0 3.4 0" stroke={LOGO_YELLOW} strokeWidth={1.6} />
      <g className={styles.whiskerLeft} strokeWidth={1.3}>
        <path d="M11 7 2 5M11 9H1.5M11 11l-9 2.5" />
      </g>
      <g className={styles.whiskerRight} strokeWidth={1.3}>
        <path d="m21 7 9-2M21 9h9.5M21 11l9 2.5" />
      </g>
    </svg>
  );
}

/** For the not-found page: a cat on a table edge, a mug it has just pushed off on the floor below. Decorative. */
export function KnockedOverCat({ width = 160 }: { width?: number }) {
  return (
    <svg
      className={styles.knockedOver}
      width={width}
      height={(width * 112) / 160}
      viewBox="0 0 160 112"
      fill="none"
      stroke="currentColor"
      strokeWidth={3.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      data-testid="knocked-over-cat"
    >
      {/* Table top and a leg */}
      <path d="M10 56h92M24 56v48" className={styles.furniture} />
      {/* Sitting cat, seen from the side, tail hanging over the back of the table */}
      <path d="M40 56c-2-14 4-26 16-28" />
      <path d="M76 56c2-10-2-20-10-24" />
      <path d="M40 56c-10 0-14 6-12 16" />
      {/* Head */}
      <path
        d="M58 34c-7 0-11-5-11-11 0-5 2-8 4-10l-1-10 8 6c2-1 4-1 6 0l8-6-1 10c2 2 4 5 4 10 0 6-4 11-11 11z"
        fill="var(--bg)"
      />
      {/* Eyes: the logo's curves, looking down at what it did */}
      <path d="M53 22q2.5 2.5 5 0" stroke={LOGO_BLUE} strokeWidth={2.8} />
      <path d="M62 22q2.5 2.5 5 0" stroke={LOGO_YELLOW} strokeWidth={2.8} />
      <path d="M58.5 27.5l1.5-2 1.5 2z" fill="currentColor" strokeWidth={1.2} />
      <path d="M53 28l-8-1M53 30l-7 2M67 28l8-1M67 30l7 2" strokeWidth={1.6} />
      {/* The paw that did it, still out past the edge */}
      <path d="M74 50c8 0 16 1 24 4" />
      {/* The mug, on its side on the floor, and a small spill */}
      <path d="M112 104h40" className={styles.furniture} />
      {/* Mug on its side: open end to the left, handle up */}
      <g className={styles.mug}>
        <path d="M120 90h22v14h-22" />
        <path d="M127 90c0-5 2-7 4-7s4 2 4 7" strokeWidth={3} />
      </g>
      <path d="M118 103c-6 1-14 1-20 0" className={styles.spill} strokeWidth={3} />
      {/* Motion marks where it fell */}
      <path d="M104 64l4 8M112 62l2 9" className={styles.motion} strokeWidth={2.5} />
    </svg>
  );
}
