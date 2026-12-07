// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import type { Track } from '../../data/types';
import { CurriculumTree } from './CurriculumTree';

afterEach(cleanup);

const TRACKS: Track[] = [
  {
    id: 't',
    title: 'Track A',
    units: [
      {
        id: 'u1',
        title: 'Unit One',
        lessons: [
          { id: 'l1', title: 'Lesson One', status: 'done', dueCount: 2 },
          { id: 'l2', title: 'Lesson Two', status: 'available', dueCount: 3 },
        ],
      },
      { id: 'u2', title: 'Unit Two', lessons: [{ id: 'l3', title: 'Lesson Three', status: 'locked', dueCount: 0 }] },
    ],
  },
];

function renderAt(path: string, activeLessonId?: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <CurriculumTree tracks={TRACKS} activeLessonId={activeLessonId} />
    </MemoryRouter>,
  );
}

describe('CurriculumTree', () => {
  it('rolls due counts up to units and tracks', () => {
    renderAt('/');
    expect(screen.getAllByLabelText('5 due')).toHaveLength(2); // track and unit one
    expect(screen.getByLabelText('2 due')).toBeTruthy();
    expect(screen.getByLabelText('3 due')).toBeTruthy();
  });

  it('links lessons and marks the active one', () => {
    renderAt('/lesson/l2', 'l2');
    const link = screen.getByRole('link', { name: /Lesson Two/ });
    expect(link.getAttribute('href')).toBe('/lesson/l2');
    expect(link.getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: /Lesson One/ }).getAttribute('aria-current')).toBeNull();
  });

  it('collapses units with only locked lessons unless they hold the active lesson', () => {
    renderAt('/');
    expect(screen.queryByRole('link', { name: /Lesson Three/ })).toBeNull();
    cleanup();
    renderAt('/lesson/l3', 'l3');
    expect(screen.getByRole('link', { name: /Lesson Three/ })).toBeTruthy();
  });

  it('is one Tab stop, moved with the arrow keys like a file explorer', async () => {
    renderAt('/lesson/l2', 'l2');
    const row = (name: string) => screen.getByText(name).closest<HTMLElement>('[data-tree-row]')!;
    // The open lesson is the tree's Tab stop.
    expect(row('Lesson Two').tabIndex).toBe(0);
    expect(row('Lesson One').tabIndex).toBe(-1);
    expect(row('Track A').tabIndex).toBe(-1);

    const key = async (k: string) => {
      await act(async () => {
        fireEvent.keyDown(document.activeElement!, { key: k });
      });
    };
    act(() => row('Lesson Two').focus());
    await key('ArrowUp');
    expect(document.activeElement).toBe(row('Lesson One'));
    expect(row('Lesson One').tabIndex).toBe(0);
    await key('ArrowLeft'); // out to the unit
    expect(document.activeElement).toBe(row('Unit One'));
    await key('ArrowLeft'); // collapses it
    expect(row('Unit One').getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('Lesson One')).toBeNull();
    await key('ArrowRight'); // expands it again
    expect(row('Unit One').getAttribute('aria-expanded')).toBe('true');
    await key('ArrowRight'); // into its first lesson
    expect(document.activeElement).toBe(row('Lesson One'));
    await key('End');
    expect(document.activeElement).toBe(row('Unit Two')); // collapsed: its lesson is locked
    await key('Home');
    expect(document.activeElement).toBe(row('Track A'));
  });
});
