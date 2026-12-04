import { describe, expect, it } from 'vitest';
import {
  answerCurrent,
  currentDrill,
  decodeStep,
  encodeStep,
  isFinished,
  isPerfect,
  lessonXp,
  solvedCount,
  startSession,
} from './session';

describe('drill session', () => {
  it('moves through drills in order when every answer is right', () => {
    let s = startSession(3);
    for (const i of [0, 1, 2]) {
      expect(currentDrill(s)).toBe(i);
      s = answerCurrent(s, true);
    }
    expect(isFinished(s)).toBe(true);
    expect(isPerfect(s)).toBe(true);
    expect(lessonXp(isPerfect(s))).toBe(15);
  });

  it('sends a missed drill to the end until it is answered right', () => {
    let s = startSession(3);
    s = answerCurrent(s, false); // miss 0
    expect(s.queue).toEqual([1, 2, 0]);
    expect(solvedCount(s)).toBe(0);
    s = answerCurrent(s, true); // 1
    s = answerCurrent(s, true); // 2
    expect(currentDrill(s)).toBe(0);
    expect(solvedCount(s)).toBe(2);
    s = answerCurrent(s, false); // miss 0 again
    expect(s.queue).toEqual([0]);
    expect(s.missed).toEqual([0]);
    s = answerCurrent(s, true);
    expect(isFinished(s)).toBe(true);
    expect(isPerfect(s)).toBe(false);
    expect(lessonXp(false)).toBe(10);
  });

  it('ignores answers after the end', () => {
    const s = startSession(0);
    expect(isFinished(s)).toBe(true);
    expect(answerCurrent(s, true)).toBe(s);
  });
});

describe('saved step', () => {
  it('round-trips the learn step and a drill queue', () => {
    expect(decodeStep(encodeStep({ step: 'learn' }), 3)).toEqual({ step: 'learn' });
    const session = { total: 12, queue: [10, 11, 3], missed: [3] };
    const enc = encodeStep({ step: 'drill', session });
    expect(enc).toBe('drill:c:ab3:3');
    expect(decodeStep(enc, 12)).toEqual({ step: 'drill', session });
  });

  it('fits in the database column for the largest encodable lesson', () => {
    const s = startSession(36);
    const enc = encodeStep({ step: 'drill', session: { ...s, missed: s.queue } });
    expect(enc.length).toBeLessThanOrEqual(100);
    expect(encodeStep({ step: 'drill', session: startSession(37) })).toBe('drill');
  });

  it('drops a saved queue that no longer fits the lesson', () => {
    expect(decodeStep('drill:3:21:', 4)).toEqual({ step: 'drill', session: null });
    expect(decodeStep('drill:3:9:', 3)).toEqual({ step: 'drill', session: null });
    expect(decodeStep('drill:3::', 3)).toEqual({ step: 'drill', session: null });
    expect(decodeStep('drill', 3)).toEqual({ step: 'drill', session: null });
    expect(decodeStep('garbage', 3)).toBeNull();
    expect(decodeStep(null, 3)).toBeNull();
  });
});
