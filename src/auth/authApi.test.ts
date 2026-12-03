import { describe, expect, it } from 'vitest';
import { safeNext } from './authApi';

describe('safeNext', () => {
  it('keeps same-site paths', () => {
    expect(safeNext('/lesson/big-o')).toBe('/lesson/big-o');
    expect(safeNext('/account?tab=profile')).toBe('/account?tab=profile');
  });

  it('falls back to home for anything that could leave the site', () => {
    for (const bad of [null, undefined, '', 'https://evil.example', '//evil.example', '/\\evil.example', 'account'])
      expect(safeNext(bad)).toBe('/');
  });

  it('never loops back into the auth pages', () => {
    expect(safeNext('/auth/callback?code=x')).toBe('/');
    expect(safeNext('/signin')).toBe('/');
  });
});
