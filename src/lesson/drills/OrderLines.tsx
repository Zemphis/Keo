import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Icon } from '../../components/Icon/Icon';
import styles from '../Lesson.module.css';

export interface OrderLinesProps {
  lines: readonly string[];
  /** Indices into `lines`, top to bottom. */
  order: number[];
  onChange: (order: number[]) => void;
  disabled?: boolean;
  /** After checking: whether each position holds the right line. */
  marks?: boolean[];
}

function move(order: number[], from: number, to: number): number[] {
  const out = [...order];
  const [item] = out.splice(from, 1);
  out.splice(to, 0, item);
  return out;
}

/**
 * Reorderable lines of code: drag a row (or its handle on touch screens), use the ↑/↓ buttons, or focus a row and
 * press Alt+↑/↓.
 */
export function OrderLines({ lines, order, onChange, disabled, marks }: OrderLinesProps) {
  const rows = useRef(new Map<number, HTMLLIElement>());
  const [dragging, setDragging] = useState<number | null>(null);
  const [announce, setAnnounce] = useState('');

  const moveTo = (key: number, to: number, focus = false) => {
    const from = order.indexOf(key);
    if (to < 0 || to >= order.length || to === from) return;
    onChange(move(order, from, to));
    setAnnounce(`Moved to position ${to + 1} of ${order.length}`);
    if (focus) requestAnimationFrame(() => rows.current.get(key)?.focus());
  };

  const onPointerDown = (e: PointerEvent<HTMLElement>, key: number) => {
    if (disabled || e.button !== 0) return;
    const onHandle = (e.target as HTMLElement).closest('[data-handle]');
    // Touch drags start from the handle only, so the rest of the row still scrolls the page.
    if (e.pointerType !== 'mouse' && !onHandle) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault(); // no text selection; this also skips the focus a click would give, so focus by hand
    e.currentTarget.focus();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(key);
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>, key: number) => {
    if (dragging !== key) return;
    // The new position is the number of other rows whose middle is above the pointer.
    let to = 0;
    for (const k of order) {
      if (k === key) continue;
      const r = rows.current.get(k)?.getBoundingClientRect();
      if (r && e.clientY > r.top + r.height / 2) to++;
    }
    if (to !== order.indexOf(key)) onChange(move(order, order.indexOf(key), to));
  };

  const endDrag = () => setDragging(null);

  const onKeyDown = (e: KeyboardEvent<HTMLLIElement>, key: number) => {
    if (disabled || !e.altKey) return;
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      moveTo(key, order.indexOf(key) + (e.key === 'ArrowUp' ? -1 : 1), true);
    }
  };

  return (
    <>
      <ol className={styles.orderList} aria-label="Lines to put in order" data-dragging={dragging !== null}>
        {order.map((key, i) => (
          <li
            key={key}
            ref={(el) => {
              if (el) rows.current.set(key, el);
              else rows.current.delete(key);
            }}
            className={styles.orderRow}
            data-active={dragging === key}
            data-mark={marks ? (marks[i] ? 'right' : 'wrong') : undefined}
            tabIndex={disabled ? -1 : 0}
            aria-label={`Line ${i + 1}: ${lines[key]}`}
            aria-describedby="order-lines-help"
            onPointerDown={(e) => onPointerDown(e, key)}
            onPointerMove={(e) => onPointerMove(e, key)}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onKeyDown={(e) => onKeyDown(e, key)}
          >
            <span className={styles.handle} data-handle aria-hidden="true">
              ⋮⋮
            </span>
            <code className={styles.orderCode}>{lines[key]}</code>
            {!disabled && (
              <span className={styles.orderButtons}>
                <button
                  type="button"
                  className={styles.orderButton}
                  aria-label={`Move line ${i + 1} up`}
                  disabled={i === 0}
                  tabIndex={-1}
                  onClick={() => moveTo(key, i - 1)}
                >
                  <Icon name="chevronDown" size={14} className={styles.up} />
                </button>
                <button
                  type="button"
                  className={styles.orderButton}
                  aria-label={`Move line ${i + 1} down`}
                  disabled={i === order.length - 1}
                  tabIndex={-1}
                  onClick={() => moveTo(key, i + 1)}
                >
                  <Icon name="chevronDown" size={14} />
                </button>
              </span>
            )}
          </li>
        ))}
      </ol>
      <p id="order-lines-help" className={styles.hint}>
        Drag the lines into order, or focus one and press Alt+↑ / Alt+↓.
      </p>
      <span className="sr-only" aria-live="polite">
        {announce}
      </span>
    </>
  );
}
