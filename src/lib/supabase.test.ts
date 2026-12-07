import { describe, expect, it } from 'vitest';
import { isSessionKey } from './supabase';

describe('isSessionKey', () => {
  it("recognises supabase-js's stored session, and nothing else", () => {
    expect(isSessionKey('sb-abcdefghijkl-auth-token')).toBe(true);
    // The PKCE verifier alone isn't a session (the ?code= on the callback URL covers that case).
    expect(isSessionKey('sb-abcdefghijkl-auth-token-code-verifier')).toBe(false);
    expect(isSessionKey('keo.theme')).toBe(false);
    expect(isSessionKey(null)).toBe(false);
  });
});
