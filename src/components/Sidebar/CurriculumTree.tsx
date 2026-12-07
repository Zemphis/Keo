import * as Collapsible from '@radix-ui/react-collapsible';
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { NavLink } from 'react-router';
import type { LessonSummary, Track, Unit } from '../../data/types';
import { Icon } from '../Icon/Icon';
import styles from './CurriculumTree.module.css';

function sumDue(lessons: LessonSummary[]) {
  return lessons.reduce((n, l) => n + l.dueCount, 0);
}

function DueBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className={styles.due} aria-label={`${count} due`}>
      {count}
    </span>
  );
}

function Folder({
  title,
  due,
  defaultOpen,
  level,
  children,
}: {
  title: string;
  due: number;
  defaultOpen: boolean;
  level: number;
  children: ReactNode;
}) {
  return (
    <Collapsible.Root defaultOpen={defaultOpen} className={styles.folder} data-level={level} data-tree-folder="">
      <Collapsible.Trigger className={styles.folderRow} style={{ paddingLeft: 8 + level * 14 }} data-tree-row="">
        <Icon name="chevronRight" size={14} className={styles.chevron} />
        <span className={styles.label}>{title}</span>
        <DueBadge count={due} />
      </Collapsible.Trigger>
      <Collapsible.Content className={styles.children}>{children}</Collapsible.Content>
    </Collapsible.Root>
  );
}

function UnitNode({ unit, activeLessonId }: { unit: Unit; activeLessonId?: string }) {
  const containsActive = unit.lessons.some((l) => l.id === activeLessonId);
  return (
    <Folder
      title={unit.title}
      due={sumDue(unit.lessons)}
      defaultOpen={containsActive || unit.lessons.some((l) => l.status !== 'locked')}
      level={1}
    >
      <ul className={styles.list}>
        {unit.lessons.map((lesson) => (
          <li key={lesson.id}>
            <NavLink
              to={`/lesson/${lesson.id}`}
              className={({ isActive }) => `${styles.lessonRow} ${isActive ? styles.active : ''}`}
              style={{ paddingLeft: 8 + 2 * 14 }}
              data-status={lesson.status}
              data-tree-row=""
            >
              <span className={styles.statusDot} aria-hidden="true" />
              <span className={styles.label}>{lesson.title}</span>
              {lesson.status === 'locked' && <span className="sr-only">(locked)</span>}
              <DueBadge count={lesson.dueCount} />
            </NavLink>
          </li>
        ))}
      </ul>
    </Folder>
  );
}

const ROW = '[data-tree-row]';
const rowsOf = (nav: HTMLElement) => [...nav.querySelectorAll<HTMLElement>(ROW)];
/** A row's folder: the trigger of the folder it sits in (for a folder row, the one around its own folder). */
function parentRow(row: HTMLElement): HTMLElement | null {
  const own = row.matches('[data-tree-folder] > [data-tree-row]') ? row.parentElement! : null;
  const folder = (own ?? row).parentElement?.closest<HTMLElement>('[data-tree-folder]');
  return folder?.querySelector<HTMLElement>(':scope > [data-tree-row]') ?? null;
}

/**
 * Keyboard use of the tree, like a file explorer: one Tab stop for the whole tree (the lesson open now, else the
 * last row used), ↑/↓ to move, → to expand or step in, ← to collapse or step out, Home/End.
 */
function useTreeKeys() {
  const nav = useRef<HTMLElement>(null);
  const current = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = nav.current;
    if (!el) return;
    const sync = () => {
      const rows = rowsOf(el);
      const kept = current.current && rows.includes(current.current) ? current.current : null;
      // While focus is in the tree it decides; from outside, Tab lands on the lesson open now.
      current.current = el.contains(document.activeElement)
        ? (kept ?? rows[0] ?? null)
        : (el.querySelector<HTMLElement>(`${ROW}[aria-current="page"]`) ?? kept ?? rows[0] ?? null);
      for (const r of rows) r.tabIndex = r === current.current ? 0 : -1;
    };
    sync();
    const onFocus = (e: FocusEvent) => {
      if ((e.target as HTMLElement).matches(ROW)) {
        current.current = e.target as HTMLElement;
        sync();
      }
    };
    // Expanding a folder or navigating adds rows and moves the active lesson.
    const observer = new MutationObserver(sync);
    observer.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-current'] });
    el.addEventListener('focusin', onFocus);
    return () => {
      observer.disconnect();
      el.removeEventListener('focusin', onFocus);
    };
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const rows = rowsOf(e.currentTarget);
    const i = rows.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    const row = rows[i];
    const expanded = row.getAttribute('aria-expanded');
    let next: HTMLElement | null | undefined;
    switch (e.key) {
      case 'ArrowDown':
        next = rows[i + 1];
        break;
      case 'ArrowUp':
        next = rows[i - 1];
        break;
      case 'Home':
        next = rows[0];
        break;
      case 'End':
        next = rows[rows.length - 1];
        break;
      case 'ArrowRight':
        if (expanded === 'false') row.click();
        else if (expanded === 'true') next = rows[i + 1];
        break;
      case 'ArrowLeft':
        if (expanded === 'true') row.click();
        else next = parentRow(row);
        break;
      default:
        return;
    }
    e.preventDefault();
    next?.focus();
  };

  return { ref: nav, onKeyDown };
}

/** File-tree style curriculum: Track › Unit › Lesson, with due counts rolled up to each folder. */
export function CurriculumTree({ tracks, activeLessonId }: { tracks: Track[]; activeLessonId?: string }) {
  const keys = useTreeKeys();
  return (
    <nav aria-label="Curriculum" className={styles.tree} {...keys}>
      {tracks.map((track) => (
        <Folder
          key={track.id}
          title={track.title}
          due={sumDue(track.units.flatMap((u) => u.lessons))}
          defaultOpen
          level={0}
        >
          {track.units.map((unit) => (
            <UnitNode key={unit.id} unit={unit} activeLessonId={activeLessonId} />
          ))}
        </Folder>
      ))}
    </nav>
  );
}
