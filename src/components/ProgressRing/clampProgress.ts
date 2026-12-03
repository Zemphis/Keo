/** Progress as a fraction from 0 to 1; NaN and infinities count as 0. */
export function clampProgress(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}
