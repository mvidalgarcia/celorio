/** The bells of San Salvador: they strike the hours by the real clock, and once at half past. */
export const STROKE_MS = 2400;
const MINUTE = 60_000;
const hours = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hour: 'numeric', hourCycle: 'h23' });

/** How many strokes are given at the hour or half hour that has just begun. */
function strokes(now: number): number {
  const minute = Math.floor(now / MINUTE) % 60;
  if (minute === 30) return 1;
  return minute === 0 ? Number(hours.format(now)) % 12 || 12 : 0;
}

/** Number of the stroke that sounds at this moment, or null while the bells are still. No two strokes share a number. */
export function strokeAt(now: number): number | null {
  const number = Math.floor((now % MINUTE) / STROKE_MS);
  return number < strokes(now) ? Math.floor(now / MINUTE) * 100 + number : null;
}
