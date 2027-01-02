import type { MapData } from './map.ts';

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const AROUND = [...SIDES, [1, 1], [1, -1], [-1, 1], [-1, -1]];
/** Rounds needed for the slope to settle, and how much each one overshoots so that it takes fewer. */
const ROUNDS = 260;
const PUSH = 1.9;
/** Tiles out from the lowest shore within which something moves with the edge of the water. */
const NEAR = 5;

/**
 * The slope of the sand the tide covers and uncovers. It goes from 0, where the sea is at its lowest, to 1, at the dry
 * sand, without any hollow in between: the water never leaves pools behind nor gets ahead of itself.
 */
export class Shore {
  /** Tiles under water that are sand at low tide. */
  readonly flooded: Uint8Array;
  private readonly height: Float32Array;
  /** Tiles the tide covers, from the lowest up; the first `under` ones are under water. */
  private readonly order: number[] = [];
  private under = 0;
  private readonly width: number;
  private readonly ways = new Map<number, number[]>();

  constructor({ terrain, width, outdoors }: MapData) {
    this.width = width;
    const rows = Math.min(outdoors, terrain.length);
    this.flooded = new Uint8Array(width * terrain.length);
    this.height = new Float32Array(width * terrain.length).fill(NaN);
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < width; x++) {
        const t = terrain[y][x];
        if (t === ',') this.order.push(y * width + x);
        this.height[y * width + x] = t === ',' ? 0.5 : t === '~' ? 0 : t === '.' ? 1 : NaN;
      }
    const beside = this.order.map((i) => SIDES.filter(([dx]) => (i % width) + dx >= 0 && (i % width) + dx < width).map(([dx, dy]) => i + dx + dy * width).filter((n) => this.height[n] >= 0));
    for (let round = 0; round < ROUNDS; round++)
      this.order.forEach((i, k) => {
        if (!beside[k].length) return;
        let sum = 0;
        for (const n of beside[k]) sum += this.height[n];
        this.height[i] += PUSH * (sum / beside[k].length - this.height[i]);
      });
    for (const i of this.order) this.height[i] = Math.min(0.999, Math.max(0.001, this.height[i]));
    this.order.sort((a, b) => this.height[a] - this.height[b]);
  }

  /** Brings the sea to that level, from 0 to 1. Returns the tiles that have changed. */
  rise(level: number): { x: number; y: number }[] {
    const from = this.under;
    while (this.under < this.order.length && this.height[this.order[this.under]] < level) this.flooded[this.order[this.under++]] = 1;
    while (this.under > 0 && this.height[this.order[this.under - 1]] >= level) this.flooded[this.order[--this.under]] = 0;
    return this.order.slice(Math.min(from, this.under), Math.max(from, this.under)).map((i) => this.at(i));
  }

  /** Where something afloat by the lowest shore is now: it keeps `away` tiles from the edge of the water, which it follows. */
  afloat(x: number, y: number, away: number): { x: number; y: number } {
    const i = y * this.width + x;
    if (this.height[i] > 0) {
      // Left on the sand when the water went away: as far as it has gone
      if (this.flooded[i]) return { x, y };
      const way = this.way(i, -1);
      return this.at(way.find((n) => this.height[n] === 0 || this.flooded[n]) ?? i);
    }
    if (!this.under) return { x, y };
    const foot = this.foot(x, y);
    if (foot < 0) return { x, y };
    const way = this.way(foot, 1);
    const wet = way.findIndex((n) => !this.flooded[n]);
    const last = (wet < 0 ? way.length : wet) - 1 - away;
    return last < 0 ? { x, y } : this.at(way[last]);
  }

  /** Where something left on the sand is now: if the sea has got there, pushed up to the edge. */
  ashore(x: number, y: number): { x: number; y: number } {
    const i = y * this.width + x;
    return this.flooded[i] ? this.at(this.way(i, 1).find((n) => !this.flooded[n]) ?? i) : { x, y };
  }

  private at = (i: number) => ({ x: i % this.width, y: Math.floor(i / this.width) });

  /** Sand of the lowest shore closest to a tile of the sea, or -1 if it is far away. */
  private foot(x: number, y: number): number {
    let best = -1;
    let nearest = NEAR + 1;
    for (let dy = -NEAR; dy <= NEAR; dy++)
      for (let dx = -NEAR; dx <= NEAR; dx++) {
        const i = (y + dy) * this.width + x + dx;
        if (x + dx < 0 || x + dx >= this.width || !(this.height[i] > 0 && this.height[i] < 1) || Math.hypot(dx, dy) >= nearest) continue;
        nearest = Math.hypot(dx, dy);
        best = i;
      }
    return best;
  }

  /** The steepest way up, or down, from a tile. */
  private way(from: number, sign: 1 | -1): number[] {
    const key = from * sign;
    const known = this.ways.get(key);
    if (known) return known;
    const way = [from];
    for (;;) {
      const here = way[way.length - 1];
      let next = here;
      for (const [dx, dy] of AROUND) {
        const n = here + dx + dy * this.width;
        if ((here % this.width) + dx >= 0 && (here % this.width) + dx < this.width && this.height[n] * sign > this.height[next] * sign) next = n;
      }
      if (next === here) break;
      way.push(next);
    }
    this.ways.set(key, way);
    return way;
  }
}
