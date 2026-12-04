import { useEffect, useRef, useState } from 'react';
import styles from './BarChart.module.css';

export interface BarSeries {
  label: string;
  /** A CSS color, normally a var(--viz-*) token. */
  color: string;
}

export interface BarDatum {
  /** Axis label (shown for some bars only). */
  label: string;
  /** Tooltip heading, e.g. the full date. */
  title: string;
  /** One value per series, stacked bottom to top in series order. */
  values: number[];
}

export interface BarChartProps {
  series: BarSeries[];
  data: BarDatum[];
  /** Accessible name and table caption. */
  label: string;
  height?: number;
  /** Show every n-th axis label. */
  labelEvery?: number;
}

const PAD = { top: 8, right: 4, bottom: 22, left: 32 };
const GAP = 2;

/** Rounded top corners only, so the bar stays anchored to the baseline. */
function topRounded(x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h);
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
}

function niceMax(v: number): number {
  if (v <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(v));
  for (const m of [1, 2, 3, 4, 5, 6, 8, 10]) if (m * step >= v) return m * step;
  return 10 * step;
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** A small stacked bar chart in SVG: recessive grid, hover tooltip, legend for 2+ series, and a table view. */
export function BarChart({ series, data, label, height = 180, labelEvery = 1 }: BarChartProps) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const totals = data.map((d) => d.values.reduce((a, b) => a + b, 0));
  const max = niceMax(Math.max(0, ...totals));
  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const plotH = height - PAD.top - PAD.bottom;
  const slot = data.length ? plotW / data.length : 0;
  const barW = Math.max(2, Math.min(24, slot * 0.7));
  const y = (v: number) => PAD.top + plotH - (v / max) * plotH;
  // A midline only where it lands on a whole number.
  const ticks = Number.isInteger(max / 2) ? [0, max / 2, max] : [0, max];

  return (
    <figure className={styles.figure}>
      {series.length > 1 && (
        <ul className={styles.legend}>
          {series.map((s) => (
            <li key={s.label}>
              <span className={styles.swatch} style={{ background: s.color }} />
              {s.label}
            </li>
          ))}
        </ul>
      )}
      <div ref={ref} className={styles.plot} onMouseLeave={() => setHover(null)}>
        {width > 0 && (
          <svg width={width} height={height} role="img" aria-label={label}>
            {ticks.map((t) => (
              <g key={t}>
                <line className={styles.grid} x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} />
                <text className={styles.tick} x={PAD.left - 6} y={y(t)} dy="0.32em" textAnchor="end">
                  {t}
                </text>
              </g>
            ))}
            {data.map((d, i) => {
              const cx = PAD.left + slot * i + slot / 2;
              const x = cx - barW / 2;
              let base = 0;
              const top = d.values.reduce((last, v, k) => (v > 0 ? k : last), -1);
              return (
                <g key={i}>
                  {hover === i && (
                    <rect
                      className={styles.highlight}
                      x={PAD.left + slot * i}
                      y={PAD.top}
                      width={slot}
                      height={plotH}
                    />
                  )}
                  {d.values.map((v, k) => {
                    if (v <= 0) return null;
                    const y0 = y(base);
                    base += v;
                    const y1 = y(base);
                    const h = Math.max(1, y0 - y1 - (k === top ? 0 : GAP));
                    return k === top ? (
                      <path key={k} d={topRounded(x, y1, barW, h, 4)} fill={series[k].color} />
                    ) : (
                      <rect key={k} x={x} y={y0 - h} width={barW} height={h} fill={series[k].color} />
                    );
                  })}
                  {i % labelEvery === 0 && (
                    <text className={styles.tick} x={cx} y={height - 6} textAnchor="middle">
                      {d.label}
                    </text>
                  )}
                  <rect
                    className={styles.hit}
                    x={PAD.left + slot * i}
                    y={PAD.top}
                    width={slot}
                    height={plotH}
                    onMouseEnter={() => setHover(i)}
                  />
                </g>
              );
            })}
          </svg>
        )}
        {hover !== null && data[hover] && (
          <div
            className={styles.tooltip}
            style={{
              left: Math.min(Math.max(PAD.left + slot * hover + slot / 2, 70), width - 70),
            }}
            role="status"
          >
            <strong>{data[hover].title}</strong>
            {series.length > 1 ? (
              <ul>
                {series.map((s, k) => (
                  <li key={s.label}>
                    <span className={styles.swatch} style={{ background: s.color }} />
                    {s.label}
                    <span className={styles.value}>{data[hover].values[k]}</span>
                  </li>
                ))}
                <li className={styles.total}>
                  Total<span className={styles.value}>{totals[hover]}</span>
                </li>
              </ul>
            ) : (
              <span className={styles.value}>
                {totals[hover]} {series[0]?.label}
              </span>
            )}
          </div>
        )}
      </div>
      <details className={styles.tableView}>
        <summary>Show as table</summary>
        <div className={styles.tableWrap}>
          <table>
            <caption className="sr-only">{label}</caption>
            <thead>
              <tr>
                <th scope="col">Day</th>
                {series.map((s) => (
                  <th key={s.label} scope="col">
                    {s.label}
                  </th>
                ))}
                {series.length > 1 && <th scope="col">Total</th>}
              </tr>
            </thead>
            <tbody>
              {data.map((d, i) => (
                <tr key={i}>
                  <th scope="row">{d.title}</th>
                  {d.values.map((v, k) => (
                    <td key={k}>{v}</td>
                  ))}
                  {series.length > 1 && <td>{totals[i]}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
