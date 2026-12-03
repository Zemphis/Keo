import { describe, expect, it } from 'vitest';
import type { Track } from '../data/types';
import { isGuestLesson } from './access';

const tracks: Track[] = [
  {
    id: 't1',
    title: 'T1',
    units: [
      { id: 'u1', title: 'U1', lessons: [{ id: 'a', title: 'A', status: 'available', dueCount: 0 }] },
      { id: 'u2', title: 'U2', lessons: [{ id: 'b', title: 'B', status: 'locked', dueCount: 0 }] },
    ],
  },
  {
    id: 't2',
    title: 'T2',
    units: [{ id: 'u3', title: 'U3', lessons: [{ id: 'c', title: 'C', status: 'locked', dueCount: 0 }] }],
  },
];

describe('isGuestLesson', () => {
  it('opens the first unit of each track to guests', () => {
    expect(isGuestLesson('a', tracks)).toBe(true);
    expect(isGuestLesson('c', tracks)).toBe(true);
  });

  it('keeps later units and unknown ids behind sign-in', () => {
    expect(isGuestLesson('b', tracks)).toBe(false);
    expect(isGuestLesson('nope', tracks)).toBe(false);
  });

  it('opens Big-O in the real (mock) curriculum', () => {
    expect(isGuestLesson('big-o')).toBe(true);
    expect(isGuestLesson('hash-maps')).toBe(false);
  });
});
