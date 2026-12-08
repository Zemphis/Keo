import { describe, expect, it } from 'vitest';
import { parseAuthDeepLink } from './authLink';

describe('parseAuthDeepLink', () => {
  it('reads the PKCE code', () => {
    expect(parseAuthDeepLink('keo://auth/callback?code=abc-123')).toEqual({ type: 'code', code: 'abc-123' });
    expect(parseAuthDeepLink('keo://auth/callback/?code=x')).toEqual({ type: 'code', code: 'x' });
  });

  it('reads errors from the query or the hash', () => {
    expect(parseAuthDeepLink('keo://auth/callback?error=access_denied&error_description=User+cancelled')).toEqual({
      type: 'error',
      message: 'User cancelled',
    });
    expect(parseAuthDeepLink('keo://auth/callback#error=server_error')).toEqual({
      type: 'error',
      message: 'server_error',
    });
    expect(parseAuthDeepLink('keo://auth/callback')).toEqual({
      type: 'error',
      message: 'The sign-in link was incomplete.',
    });
  });

  it('ignores other links', () => {
    expect(parseAuthDeepLink('keo://lesson/abc')).toBeNull();
    expect(parseAuthDeepLink('https://example.com/auth/callback?code=x')).toBeNull();
    expect(parseAuthDeepLink('not a url')).toBeNull();
  });
});
