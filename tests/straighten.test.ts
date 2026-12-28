import { describe, expect, it } from 'vitest';
import { straighten, STREETS, type Pt } from '../tools/straighten.ts';

const run = (points: Pt[], lines: number[][]) => straighten(lines, (id) => points[id], STREETS).lines;
const allStraight = (lines: Pt[][][]) =>
  lines.flat().every((pts) => pts.every((p, i) => !i || p[0] === pts[i - 1][0] || p[1] === pts[i - 1][1]));

describe('straighten', () => {
  it('convierte una manzana torcida en un rectángulo', () => {
    const block: Pt[] = [[0, 0], [60, 12], [48, 60], [-10, 48]];
    const lines = run(block, [[0, 1], [1, 2], [2, 3], [3, 0]]);
    expect(allStraight(lines)).toBe(true);
    expect(lines.every(([only]) => only.length === 2)).toBe(true); // sin escalones
  });

  it('hace pocas esquinas en una diagonal', () => {
    const [[pts]] = run([[0, 0], [50, 50]], [[0, 1]]);
    expect(allStraight([[pts]])).toBe(true);
    expect(pts.length).toBeLessThanOrEqual(8);
    expect([pts[0], pts.at(-1)]).toEqual([[0, 0], [50, 50]]);
  });

  it('mantiene unidas las calles que se cruzan', () => {
    const [main, side] = run([[0, 0], [40, 6], [80, 3], [45, 50]], [[0, 1, 2], [1, 3]]);
    const start = side[0][0];
    expect(main.flat().some((p) => p[0] === start[0] && p[1] === start[1])).toBe(true);
  });

  it('convierte una glorieta en un rectángulo unido a su calle', () => {
    const points: Pt[] = [[0, 0], [0, 20], [5, 25], [0, 30], [-5, 25]];
    const [, ring] = run(points, [[0, 1], [3, 4, 1, 2, 3]]);
    expect(allStraight([ring])).toBe(true);
    expect(ring[0]).toHaveLength(5);
  });

  it('conserva la forma del lazo al final de una calle', () => {
    const points: Pt[] = [[0, 0], [40, 0], [40, 4], [52, 6], [54, 0], [48, -4], [40, 30]];
    const { lines, loops } = straighten([[0, 1, 2, 6], [2, 3, 4, 5, 1]], (id) => points[id], STREETS);
    expect(loops).toHaveLength(1);
    expect(lines[1]).toHaveLength(0);
    const xs = loops[0].ring.map((p) => p[0]);
    const ys = loops[0].ring.map((p) => p[1]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(10);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(8);
  });
});
