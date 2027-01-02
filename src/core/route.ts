import type { Direction } from './actor.ts';

type Point = { x: number; y: number };
/** `dx`, `dy`: where it goes, exactly; `facing`, the closest of the four directions. */
export type Spot = Point & { facing: Direction; dx: number; dy: number };

/** Stable pseudo-random from 0 to 1: everyone in a room gets the same. */
export function hash(a: number, b: number): number {
  let h = Math.imul(a + 7919, 374761393) ^ Math.imul(b + 104729, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** A way made of straight stretches: horizontal, vertical or diagonal. */
export class Route {
  readonly length: number;
  private readonly stretches: { from: Point; dx: number; dy: number; start: number; size: number; facing: Direction }[] = [];

  constructor(points: Point[]) {
    let length = 0;
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]];
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const size = Math.hypot(dx, dy);
      if (!size) continue;
      const facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      this.stretches.push({ from: a, dx: dx / size, dy: dy / size, start: length, size, facing });
      length += size;
    }
    this.length = length;
  }

  at(distance: number): Spot {
    const d = Math.min(Math.max(distance, 0), this.length);
    const s = this.stretches.find((o) => d <= o.start + o.size) ?? this.stretches[this.stretches.length - 1];
    return { x: s.from.x + s.dx * (d - s.start), y: s.from.y + s.dy * (d - s.start), facing: s.facing, dx: s.dx, dy: s.dy };
  }
}
