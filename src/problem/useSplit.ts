import { useCallback, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function read(key: string, fallback: number, min: number, max: number): number {
  try {
    const v = Number(localStorage.getItem(key));
    return v > 0 ? clamp(v, min, max) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * A draggable divider between two panes. `size` is the first pane's share of the container (0–1), remembered in
 * localStorage. The divider also moves with the arrow keys (Home/End jump to the limits).
 */
export function useSplit(
  key: string,
  container: RefObject<HTMLElement | null>,
  { axis, initial, min = 0.2, max = 0.8 }: { axis: 'x' | 'y'; initial: number; min?: number; max?: number },
) {
  const [size, setSize] = useState(() => read(key, initial, min, max));
  const dragging = useRef(false);

  const commit = useCallback(
    (v: number) => {
      const next = clamp(v, min, max);
      setSize(next);
      try {
        localStorage.setItem(key, next.toFixed(3));
      } catch {
        // Private mode: the size just isn't remembered.
      }
    },
    [key, min, max],
  );

  const at = useCallback(
    (e: PointerEvent) => {
      const box = container.current?.getBoundingClientRect();
      if (!box) return null;
      return axis === 'x' ? (e.clientX - box.left) / box.width : (e.clientY - box.top) / box.height;
    },
    [axis, container],
  );

  const handleProps = {
    role: 'separator',
    tabIndex: 0,
    'aria-orientation': axis === 'x' ? ('vertical' as const) : ('horizontal' as const),
    'aria-valuemin': Math.round(min * 100),
    'aria-valuemax': Math.round(max * 100),
    'aria-valuenow': Math.round(size * 100),
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      dragging.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.preventDefault();
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (!dragging.current) return;
      const v = at(e);
      if (v !== null) setSize(clamp(v, min, max));
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      if (!dragging.current) return;
      dragging.current = false;
      const v = at(e);
      if (v !== null) commit(v);
    },
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      const back = axis === 'x' ? 'ArrowLeft' : 'ArrowUp';
      const forward = axis === 'x' ? 'ArrowRight' : 'ArrowDown';
      if (e.key === back) commit(size - 0.05);
      else if (e.key === forward) commit(size + 0.05);
      else if (e.key === 'Home') commit(min);
      else if (e.key === 'End') commit(max);
      else return;
      e.preventDefault();
    },
  };
  return { size, handleProps };
}
