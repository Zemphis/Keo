// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { clampProgress } from './clampProgress';
import { ProgressRing } from './ProgressRing';

afterEach(cleanup);

describe('clampProgress', () => {
  it('clamps to 0..1 and treats non-finite values as 0', () => {
    expect(clampProgress(-0.5)).toBe(0);
    expect(clampProgress(0.42)).toBe(0.42);
    expect(clampProgress(3)).toBe(1);
    expect(clampProgress(Number.NaN)).toBe(0);
    expect(clampProgress(Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe('ProgressRing', () => {
  it('exposes progress to assistive tech as a percentage', () => {
    render(<ProgressRing value={0.6} label="Daily goal" />);
    const bar = screen.getByRole('progressbar', { name: 'Daily goal' });
    expect(bar.getAttribute('aria-valuenow')).toBe('60');
    expect(bar.getAttribute('aria-valuemin')).toBe('0');
    expect(bar.getAttribute('aria-valuemax')).toBe('100');
  });

  it('clamps out-of-range values', () => {
    render(<ProgressRing value={1.7} label="Over" />);
    expect(screen.getByRole('progressbar', { name: 'Over' }).getAttribute('aria-valuenow')).toBe('100');
  });
});
