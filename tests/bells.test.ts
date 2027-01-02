import { describe, expect, it } from 'vitest';
import { STROKE_MS, strokeAt } from '../src/core/bells.ts';

/** Strokes heard in the minute that begins at this time. */
const heard = (iso: string) => {
  const found = new Set<number>();
  for (let ms = 0; ms < 60_000; ms += STROKE_MS / 8) {
    const stroke = strokeAt(Date.parse(iso) + ms);
    if (stroke !== null) found.add(stroke);
  }
  return found.size;
};

describe('Bells', () => {
  it('strike the hours of Celorio, in winter and in summer', () => {
    expect(heard('2027-01-10T14:00:00Z')).toBe(3);
    expect(heard('2027-07-10T14:00:00Z')).toBe(4);
    expect(heard('2027-01-10T11:00:00Z')).toBe(12);
    expect(heard('2027-01-10T23:00:00Z')).toBe(12);
  });

  it('strike once at half past and are still the rest of the time', () => {
    expect(heard('2027-01-10T14:30:00Z')).toBe(1);
    expect(heard('2027-01-10T14:01:00Z')).toBe(0);
    expect(heard('2027-01-10T14:45:00Z')).toBe(0);
  });
});
