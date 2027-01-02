import { describe, expect, it } from 'vitest';
import { darkness, glow, sunAltitude } from '../src/core/daylight.ts';

const at = (iso: string) => sunAltitude(Date.parse(iso));

describe('Daylight', () => {
  it('follows the real sun of Celorio', () => {
    // 90° − latitude ± tilt of the Earth, at solar noon
    expect(at('2027-06-21T12:21:00Z')).toBeCloseTo(70, 0);
    expect(at('2027-12-21T12:17:00Z')).toBeCloseTo(23.1, 0);
    // Equinox: it rises and sets twelve hours apart
    expect(Math.abs(at('2027-03-20T06:27:00Z'))).toBeLessThan(2);
    expect(Math.abs(at('2027-03-20T18:27:00Z'))).toBeLessThan(2);
  });

  it('is bright by day, golden at sunset and dark at night', () => {
    expect(darkness(at('2027-07-01T12:00:00Z'))).toBe(0);
    expect(glow(at('2027-07-01T12:00:00Z'))).toBe(0);
    expect(glow(1)).toBe(1);
    expect(darkness(at('2027-01-02T23:00:00Z'))).toBe(1);
  });
});
