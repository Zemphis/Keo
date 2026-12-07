import { describe, expect, it } from 'vitest';
import { PUN_CHANCE, punFor, PUNS } from './playful';

describe('punFor', () => {
  it('is rare: only rolls below the chance get a pun', () => {
    expect(punFor(PUN_CHANCE, true)).toBeNull();
    expect(punFor(0.99, true)).toBeNull();
    expect(punFor(0, true)).toBe(PUNS[0]);
  });

  it('spreads over every pun', () => {
    const seen = new Set<string>();
    for (let r = 0; r < PUN_CHANCE; r += PUN_CHANCE / 100) seen.add(punFor(r, true)!);
    expect(seen).toEqual(new Set(PUNS));
  });

  it('never appears when playful copy is off', () => {
    for (let r = 0; r < 1; r += 0.01) expect(punFor(r, false)).toBeNull();
  });
});
