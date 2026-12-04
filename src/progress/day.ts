/**
 * The calendar day ('YYYY-MM-DD') that `date` falls on in `timeZone` (the profile's, else the browser's).
 * daily_stats rows are keyed by this, so a day means the same thing on every device.
 */
export function localDay(date: Date, timeZone?: string | null): string {
  const fmt = (tz: string | undefined) =>
    new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  try {
    return fmt(timeZone ?? undefined);
  } catch {
    return fmt(undefined); // An unknown zone name: fall back to the browser's.
  }
}
