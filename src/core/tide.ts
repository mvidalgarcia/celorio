/**
 * The tide in Celorio at any moment, worked out from the clock. Each line is one of the cycles of the moon and the sun
 * that add up to it: degrees an hour, metres, and degrees of delay from the start of 2027, UTC. They were fitted to a
 * year of sea levels from Open-Meteo, which they follow to within about 10 cm.
 */
const START = Date.UTC(2027, 0, 1);
const CYCLES = [
  [28.9841042, 1.2577, 285.06], [30, 0.4503, 124.82], [28.4397295, 0.2635, 0.65], [30.0821373, 0.1626, 273.44],
  [15.0410686, 0.0733, 54.9], [13.9430356, 0.0793, 169.73], [14.9589314, 0.0207, 75.06], [13.3986609, 0.0252, 214.97],
  [57.9682084, 0.0195, 344.51], [28.5125831, 0.0504, 5.39], [27.9682084, 0.0458, 79.46], [27.8953548, 0.0385, 76.73],
  [29.5284789, 0.0384, 25.68], [29.9589333, 0.0255, 114.85],
];
/** Metres above and below the mean that the highest spring tides reach. */
const SPRING = 2.15;
const MINUTE = 60_000;

/** Metres over the mean sea level. */
export function tideHeight(now: number): number {
  const hours = (now - START) / 3_600_000;
  return CYCLES.reduce((sum, [speed, metres, delay]) => sum + metres * Math.cos(((speed * hours - delay) * Math.PI) / 180), 0);
}

/** How far up the beach the sea is: 0 at the lowest tides of the year, 1 at the highest. */
export const tideLevel = (now: number): number => Math.min(1, Math.max(0, 0.5 + tideHeight(now) / (2 * SPRING)));

export const isRising = (now: number): boolean => tideHeight(now + MINUTE) > tideHeight(now);

/** When it turns next: high water if it is rising, low water if it is falling. */
export function nextTurn(now: number): number {
  const rising = isRising(now);
  let at = now;
  while (isRising(at) === rising) at += MINUTE;
  return at;
}
