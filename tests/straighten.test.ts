import { describe, expect, it } from 'vitest';
import { straighten, STREETS, type Pt } from '../tools/straighten.ts';

const run = (points: Pt[], lines: number[][]) => straighten(lines, (id) => points[id], STREETS).lines;
const allStraight = (lines: Pt[][][]) =>
  lines.flat().every((pts) => pts.every((p, i) => !i || p[0] === pts[i - 1][0] || p[1] === pts[i - 1][1]));

describe('straighten', () => {
  it('turns a skewed block into a rectangle', () => {
    const block: Pt[] = [[0, 0], [60, 12], [48, 60], [-10, 48]];
    const lines = run(block, [[0, 1], [1, 2], [2, 3], [3, 0]]);
    expect(allStraight(lines)).toBe(true);
    expect(lines.every(([only]) => only.length === 2)).toBe(true); // no steps
  });

  it('makes a diagonal vertical when told to, with its side streets still joined', () => {
    const points: Pt[] = [[40, 300], [54, 244], [89, 180], [10, 240]];
    const { lines } = straighten([[0, 1, 2], [3, 1]], (id) => points[id], STREETS, [], [{ x: 79, nodes: [0, 1, 2] }]);
    expect(lines[0].flat().every((p) => p[0] === 79)).toBe(true);
    expect(lines[0].flat()).toContainEqual(lines[1].at(-1)!.at(-1));
  });

  it('makes few corners on a diagonal', () => {
    const [[pts]] = run([[0, 0], [50, 50]], [[0, 1]]);
    expect(allStraight([[pts]])).toBe(true);
    expect(pts.length).toBeLessThanOrEqual(8);
    expect([pts[0], pts.at(-1)]).toEqual([[0, 0], [50, 50]]);
  });

  it('keeps crossing streets joined', () => {
    const [main, side] = run([[0, 0], [40, 6], [80, 3], [45, 50]], [[0, 1, 2], [1, 3]]);
    const start = side[0][0];
    expect(main.flat().some((p) => p[0] === start[0] && p[1] === start[1])).toBe(true);
  });

  it('turns a roundabout into a rectangle joined to its street', () => {
    const points: Pt[] = [[0, 0], [0, 20], [5, 25], [0, 30], [-5, 25]];
    const [, ring] = run(points, [[0, 1], [3, 4, 1, 2, 3]]);
    expect(allStraight([ring])).toBe(true);
    expect(ring[0]).toHaveLength(5);
  });

  it('keeps the shape of the loop at the end of a street', () => {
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
