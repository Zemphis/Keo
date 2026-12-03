import * as Collapsible from '@radix-ui/react-collapsible';
import type { ReactNode } from 'react';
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
    <Collapsible.Root defaultOpen={defaultOpen} className={styles.folder} data-level={level}>
      <Collapsible.Trigger className={styles.folderRow} style={{ paddingLeft: 8 + level * 14 }}>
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

/** File-tree style curriculum: Track › Unit › Lesson, with due counts rolled up to each folder. */
export function CurriculumTree({ tracks, activeLessonId }: { tracks: Track[]; activeLessonId?: string }) {
  return (
    <nav aria-label="Curriculum" className={styles.tree}>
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
