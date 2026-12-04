import styles from './Logo.module.css';

const base = import.meta.env.BASE_URL;

/**
 * The Keo cat logo. Both versions are in the page and CSS shows the one that
 * matches the current theme, so switching themes never flickers or reloads.
 * Sources: brand/ (regenerate with `npm run build:brand`).
 */
export function Logo({ height = 16, label, className }: { height?: number; label?: string; className?: string }) {
  return (
    <span
      className={`${styles.logo} ${className ?? ''}`}
      style={{ height }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-testid="logo"
    >
      <img className={styles.dark} src={`${base}brand/logo-dark.png`} alt="" draggable={false} />
      <img className={styles.light} src={`${base}brand/logo-light.png`} alt="" draggable={false} />
    </span>
  );
}
