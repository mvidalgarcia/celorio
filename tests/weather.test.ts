import { describe, expect, it } from 'vitest';
import { intensity, readWeather, slant } from '../src/core/weather.ts';

const answer = (change = {}) => ({
  current: { interval: 900, precipitation: 0, weather_code: 0, cloud_cover: 10, wind_speed_10m: 20, wind_direction_10m: 270, ...change },
});

describe('Weather', () => {
  it('reads what falls as millimetres an hour', () => {
    expect(readWeather(answer())).toMatchObject({ rain: 0, snow: false, storm: false, fog: false, cloud: 0.1 });
    expect(readWeather(answer({ precipitation: 0.7, weather_code: 61 }))?.rain).toBeCloseTo(2.8);
    expect(readWeather(answer({ weather_code: 51 }))?.rain).toBeGreaterThan(0);
  });

  it('tells snow, storms and fog apart', () => {
    expect(readWeather(answer({ weather_code: 73 }))).toMatchObject({ snow: true, storm: false });
    expect(readWeather(answer({ weather_code: 81 }))).toMatchObject({ snow: false, storm: false });
    expect(readWeather(answer({ weather_code: 95 }))?.storm).toBe(true);
    expect(readWeather(answer({ weather_code: 45 }))).toMatchObject({ fog: true, rain: 0 });
  });

  it('does not accept anything else', () => {
    for (const bad of [null, {}, { error: true }, answer({ precipitation: null }), answer({ weather_code: 'x' })]) expect(readWeather(bad)).toBeNull();
  });

  it('is blown by the wind: one from the west pushes the drops east', () => {
    expect(slant(readWeather(answer())!)).toBeGreaterThan(0);
    expect(slant(readWeather(answer({ wind_direction_10m: 90 }))!)).toBeLessThan(0);
    expect(intensity(0)).toBe(0);
    expect(intensity(0.3)).toBeLessThan(intensity(8));
    expect(intensity(100)).toBeLessThanOrEqual(1);
  });
});
