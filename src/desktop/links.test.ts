// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { externalHref } from './links';

const origin = 'http://tauri.localhost';

function link(href: string) {
  const a = document.createElement('a');
  a.href = href;
  const span = document.createElement('span');
  a.append(span);
  return span;
}

describe('externalHref', () => {
  it('sends other sites to the browser', () => {
    expect(externalHref(link('https://ko-fi.com/zemphis'), origin)).toBe('https://ko-fi.com/zemphis');
    expect(externalHref(link('mailto:hi@example.com'), origin)).toBe('mailto:hi@example.com');
  });

  it('keeps links inside the app', () => {
    expect(externalHref(link('/settings'), origin)).toBeNull();
    expect(externalHref(link(`${origin}/review`), origin)).toBeNull();
  });

  it('ignores clicks outside links and unknown schemes', () => {
    expect(externalHref(document.createElement('button'), origin)).toBeNull();
    expect(externalHref(link('javascript:alert(1)'), origin)).toBeNull();
    expect(externalHref(null, origin)).toBeNull();
  });
});
