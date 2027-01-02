/** The sun over Celorio, by the real clock: everybody in the village sees the same sky. */
const LAT = (43.431 * Math.PI) / 180;
const LON = -4.807;
const DAY = 86_400_000;

/** How high the sun is, in degrees over the horizon. Good to within a degree. */
export function sunAltitude(now: number): number {
  const days = now / DAY - 10957.5; // since noon of 1 January 2000
  const anomaly = ((357.528 + 0.9856003 * days) * Math.PI) / 180;
  const longitude = ((280.46 + 0.9856474 * days + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * Math.PI) / 180;
  const tilt = 0.40909;
  const declination = Math.asin(Math.sin(tilt) * Math.sin(longitude));
  const ascension = Math.atan2(Math.cos(tilt) * Math.sin(longitude), Math.cos(longitude));
  const sidereal = ((280.46062 + 360.98564737 * days + LON) * Math.PI) / 180;
  const altitude = Math.asin(Math.sin(LAT) * Math.sin(declination) + Math.cos(LAT) * Math.cos(declination) * Math.cos(sidereal - ascension));
  return (altitude * 180) / Math.PI;
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** From 0, by day, to 1, when the night has closed in. */
export const darkness = (altitude: number) => clamp((1 - altitude) / 9);

/** Golden light around sunrise and sunset, from 0 to 1. */
export const glow = (altitude: number) => clamp(1 - Math.abs(altitude - 1) / 6);
