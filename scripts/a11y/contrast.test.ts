// WCAG AA contrast for the color tokens (ROADMAP step 38), in both themes: 4.5:1 for text, 3:1 for the focus ring
// and form-field outlines. Reads src/styles/tokens.css, so a palette change that breaks AA fails here.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../../src/styles/tokens.css', import.meta.url), 'utf8');

function block(selector: string): Record<string, string> {
  const start = css.indexOf(selector);
  const body = css.slice(start, css.indexOf('}', start));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}

const dark = block(":root,\n[data-theme='dark']");
const THEMES = { dark, light: { ...dark, ...block("[data-theme='light']") } };

type Rgb = [number, number, number];

/** A token's color; translucent ones are composited over `under`. */
function color(value: string, under: Rgb = [0, 0, 0]): Rgb {
  if (value.startsWith('#')) {
    const h = value.slice(1);
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb;
  }
  const m = /rgba\(([\d.]+),\s*([\d.]+),\s*([\d.]+),\s*([\d.]+)\)/.exec(value);
  if (!m) throw new Error(`can't read color ${value}`);
  const a = Number(m[4]);
  return [1, 2, 3].map((k, i) => Number(m[k]) * a + under[i] * (1 - a)) as Rgb;
}

function luminance([r, g, b]: Rgb): number {
  const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function ratio(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const SURFACES = ['bg', 'bg-alt', 'bg-raised'];
const TEXT = [
  'text',
  'text-muted',
  'text-faint',
  'accent',
  'accent-text',
  'accent-2',
  'accent-2-text',
  'danger',
  'warning',
  'info',
  'example',
];
/** Text shown on a tinted background (callout titles, badges, feedback, selected rows). */
const ON_TINT: [string, string][] = [
  ['accent-text', 'accent-muted'],
  ['accent-2-text', 'accent-2-muted'],
  ['danger', 'danger-muted'],
  ['info', 'info-muted'],
  ['warning', 'warning-muted'],
  ['example', 'example-muted'],
  ['text', 'accent-2-muted'],
  ['text', 'accent-muted'],
];

describe.each(Object.entries(THEMES))('%s theme', (_name, t) => {
  const c = (token: string, under?: Rgb) => color(t[token], under);

  it.each(TEXT)('--%s is readable text on every surface', (fg) => {
    for (const bg of SURFACES) expect(ratio(c(fg), c(bg)), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
  });

  it.each(['text', 'syn-keyword', 'syn-string', 'syn-number', 'syn-comment', 'syn-function', 'syn-type', 'syn-meta'])(
    '--%s is readable in the code editor',
    (fg) => {
      for (const bg of ['code-bg', 'bg']) expect(ratio(c(fg), c(bg)), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
      // On the active line too.
      expect(ratio(c(fg), c('bg-hover', c('code-bg'))), `${fg} on the active line`).toBeGreaterThanOrEqual(4.5);
    },
  );

  it('button text on the accent', () => {
    expect(ratio(c('text-on-accent'), c('accent'))).toBeGreaterThanOrEqual(4.5);
    expect(ratio(c('text-on-accent'), c('accent-hover'))).toBeGreaterThanOrEqual(4.5);
    expect(ratio([255, 255, 255], c('danger-strong')), 'danger button').toBeGreaterThanOrEqual(4.5);
  });

  it.each(ON_TINT)('--%s on --%s', (fg, tint) => {
    for (const bg of SURFACES) {
      const under = c(bg);
      expect(ratio(c(fg, under), c(tint, under)), `${_name}: ${fg} on ${tint} over ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('the focus ring and form-field outlines stand out (3:1)', () => {
    for (const bg of SURFACES) {
      expect(ratio(c('accent'), c(bg)), `focus ring on ${bg}`).toBeGreaterThanOrEqual(3);
      if (bg !== 'bg-raised')
        expect(ratio(c('border-input'), c(bg)), `field outline on ${bg}`).toBeGreaterThanOrEqual(3);
    }
  });
});
