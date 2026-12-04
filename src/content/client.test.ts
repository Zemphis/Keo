import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearContentCache, loadLesson, retryFailedContent } from './client';

afterEach(() => {
  vi.unstubAllGlobals();
  clearContentCache();
});

describe('content cache', () => {
  it('keeps a failed request (so React sees the error) until a retry, which fetches again', async () => {
    const fetch = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'a' }), { status: 200 }));
    vi.stubGlobal('fetch', fetch);

    const first = loadLesson('a');
    await expect(first).rejects.toThrow('Failed to fetch');
    expect(loadLesson('a')).toBe(first); // Same promise: no endless refetching while suspended.
    expect(fetch).toHaveBeenCalledTimes(1);

    retryFailedContent();
    await expect(loadLesson('a')).resolves.toEqual({ id: 'a' });
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
