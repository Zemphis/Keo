import { describe, expect, it } from 'vitest';
import { readCaptchaMessage } from './captchaFrame';

const page = 'https://zemphis.github.io/Keo/captcha/';
const origin = 'https://zemphis.github.io';

describe('readCaptchaMessage', () => {
  it('accepts tokens and status from the captcha page', () => {
    expect(readCaptchaMessage(origin, { source: 'keo-captcha', type: 'token', token: 't1' }, page)).toEqual({
      type: 'token',
      token: 't1',
    });
    expect(readCaptchaMessage(origin, { source: 'keo-captcha', type: 'expired' }, page)).toEqual({ type: 'expired' });
    expect(readCaptchaMessage(origin, { source: 'keo-captcha', type: 'error', code: 110200 }, page)).toEqual({
      type: 'error',
      code: '110200',
    });
    expect(readCaptchaMessage(origin, { source: 'keo-captcha', type: 'size', height: 65 }, page)).toEqual({
      type: 'size',
      height: 65,
    });
  });

  it('ignores other origins and malformed messages', () => {
    const token = { source: 'keo-captcha', type: 'token', token: 't1' };
    expect(readCaptchaMessage('https://evil.example', token, page)).toBeNull();
    expect(readCaptchaMessage(origin, { ...token, source: 'other' }, page)).toBeNull();
    expect(readCaptchaMessage(origin, { source: 'keo-captcha', type: 'token', token: '' }, page)).toBeNull();
    expect(readCaptchaMessage(origin, 'token', page)).toBeNull();
    expect(readCaptchaMessage(origin, { source: 'keo-captcha', type: 'size', height: 1e9 }, page)).toBeNull();
  });
});
