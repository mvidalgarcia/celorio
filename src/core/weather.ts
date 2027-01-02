/** The weather in Celorio right now, as the server passes it on and the game draws it. */
export type Weather = {
  /** Millimetres an hour; if it is snowing, of melted snow. */
  rain: number;
  snow: boolean;
  storm: boolean;
  fog: boolean;
  /** How much of the sky is covered, from 0 to 1. */
  cloud: number;
  /** Kilometres an hour, and degrees it comes from: 270 is a west wind. */
  wind: number;
  from: number;
};

export const CLEAR: Weather = { rain: 0, snow: false, storm: false, fog: false, cloud: 0, wind: 5, from: 270 };

export const WEATHER_URL =
  'https://api.open-meteo.com/v1/forecast?latitude=43.43&longitude=-4.81&current=precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m';

/** Drizzle that is not enough to be measured. */
const TRACE = 0.3;

/** From the answer of Open-Meteo; null if it is not what was expected. */
export function readWeather(answer: unknown): Weather | null {
  const now = (answer as { current?: Record<string, unknown> } | null)?.current;
  const keys = ['precipitation', 'weather_code', 'cloud_cover', 'wind_speed_10m', 'wind_direction_10m'];
  if (!now || !keys.every((k) => Number.isFinite(now[k]))) return null;
  const [fallen, code, cloud, wind, from] = keys.map((k) => now[k] as number);
  // What has fallen in the last stretch, 15 minutes, to millimetres an hour
  const stretch = Number.isFinite(now.interval) && (now.interval as number) > 0 ? (now.interval as number) : 900;
  const rain = (fallen * 3600) / stretch;
  // WMO codes: from 51 on, something is falling
  const wet = code >= 51;
  return {
    rain: wet ? Math.max(rain, TRACE) : rain,
    snow: (code >= 71 && code <= 77) || code === 85 || code === 86,
    storm: code >= 95,
    fog: code === 45 || code === 48,
    cloud: Math.min(1, Math.max(0, cloud / 100)),
    wind,
    from,
  };
}

/** How hard it rains to the eye, from 0 to 1: drizzle already shows, and a downpour does not fill the screen. */
export const intensity = (rain: number) => (rain > 0 ? 0.12 + 0.88 * (1 - Math.exp(-rain / 4)) : 0);

/** How many pixels a drop moves east for each one it falls. */
export const slant = ({ wind, from }: Weather) => Math.max(-0.9, Math.min(0.9, (-Math.sin((from * Math.PI) / 180) * wind) / 55));
