// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useTheme } from './theme';
import { ThemeProvider } from './ThemeProvider';

// Probe publishes the hook's value through a test-only effect.
const probe: { api?: ReturnType<typeof useTheme> } = {};
function Probe() {
  const api = useTheme();
  useEffect(() => {
    probe.api = api;
  });
  return null;
}

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});
afterEach(cleanup);

describe('ThemeProvider', () => {
  it('defaults to dark', () => {
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(probe.api!.theme).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('saves the chosen theme and restores it on the next mount', () => {
    const first = render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    act(() => probe.api!.toggleTheme());
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('keo.theme')).toBe('light');
    first.unmount();

    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(probe.api!.theme).toBe('light');
  });

  it('falls back to dark for unknown stored values', () => {
    localStorage.setItem('keo.theme', 'purple');
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(probe.api!.theme).toBe('dark');
  });
});
