import { darkness, glow, sunAltitude } from '../core/daylight.ts';
import { CLEAR, intensity, type Weather } from '../core/weather.ts';

/** How often the weather is asked for, and how soon if there was no answer. */
const EVERY_MS = 10 * 60_000;
const RETRY_MS = 60_000;
/** Seconds the weather takes to change. */
const EASE = 6;

/** Skies to try out from the debug panel. */
const TRIALS: Record<string, Partial<Weather>> = {
  clear: {}, cloudy: { cloud: 1 }, drizzle: { cloud: 1, rain: 0.4 }, rain: { cloud: 1, rain: 5, wind: 20 },
  storm: { cloud: 1, rain: 14, wind: 45, storm: true }, snow: { cloud: 1, rain: 3, snow: true, wind: 10 }, fog: { cloud: 1, fog: true },
};
const SUNS: Record<string, number> = { day: 50, sunset: 1, night: -30 };

/** The sun and the weather of the real Celorio, or those chosen in the debug panel. */
export class Sky {
  /** From 0 to 1, all of them. */
  dark = 0;
  golden = 0;
  cloud = 0;
  rain = 0;
  fog = 0;
  /** What is going on, to know what falls and where the wind blows from. */
  weather: Weather = CLEAR;
  private real: Weather = CLEAR;
  private trial: Weather | null = null;
  private sun: number | null = null;
  private askAt = 0;
  private asking = false;
  private settled = false;

  constructor() {
    const pick = (id: string, change: (value: string) => void) => {
      const select = document.getElementById(id) as HTMLSelectElement;
      select.addEventListener('change', () => change(select.value));
    };
    pick('debug-weather', (value) => (this.trial = TRIALS[value] ? { ...CLEAR, ...TRIALS[value] } : null));
    pick('debug-sun', (value) => (this.sun = SUNS[value] ?? null));
  }

  /** Does it rain enough for an umbrella? Nobody opens one for a bit of drizzle, or for snow. */
  get pouring() {
    return this.rain > 0.3 && !this.weather.snow;
  }

  /** Is it no day for the beach? */
  get unpleasant() {
    return this.rain > 0.05 || this.dark > 0.3;
  }

  update(now: number, seconds: number) {
    if (Date.now() >= this.askAt && !this.asking) void this.ask();
    this.weather = this.trial ?? this.real;
    const altitude = this.sun ?? sunAltitude(now);
    const step = this.settled ? Math.min(1, seconds / EASE) : 1;
    const ease = (from: number, to: number) => (Math.abs(to - from) <= step ? to : from + Math.sign(to - from) * step);
    this.cloud = ease(this.cloud, this.weather.cloud);
    this.rain = ease(this.rain, intensity(this.weather.rain));
    this.fog = ease(this.fog, this.weather.fog ? 1 : 0);
    this.dark = darkness(altitude);
    this.golden = glow(altitude) * (1 - this.cloud * 0.85);
  }

  private async ask() {
    this.asking = true;
    let wait = RETRY_MS;
    try {
      const answer = await fetch('/api/weather');
      if (answer.ok) {
        this.real = (await answer.json()) as Weather;
        wait = EVERY_MS;
      }
    } catch {
      // Without a server, or without a connection, whatever there was goes on
    }
    this.askAt = Date.now() + wait;
    this.asking = false;
    // The first time there is nothing to change from
    setTimeout(() => (this.settled = true), 100);
  }
}
