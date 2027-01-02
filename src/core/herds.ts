import type { WorldMap } from './map.ts';
import { isLawn } from './map.ts';
import { hash } from './route.ts';

export type Herd = { x: number; y: number; kind: 'cow' | 'sheep'; count: number };
/** Centre of its feet, in fractional tiles. */
export type Beast = { kind: Herd['kind']; id: number; x: number; y: number; left: boolean; doing: 'walk' | 'graze' | 'stand' };

/** Milliseconds between one walk and the next, and tiles per second when they walk. */
const EVERY = 26_000;
const PACE = 0.7;
/** Tiles each one gets away from its own patch, across and down. */
const ROAM = { x: 4, y: 2 };
/** Tiles from the middle of the herd to the furthest patches, and between patches. */
const SPREAD = 9;
const GAP = 4.5;
/** Half of what each one takes up, in tiles. */
const HALF = { cow: { x: 0.95, y: 0.45 }, sheep: { x: 0.6, y: 0.4 } };

/**
 * Cows and sheep grazing in the meadows. Where each one is depends only on the clock, so everyone in a room sees them
 * in the same place without exchanging messages.
 */
export class Herds {
  readonly beasts: Beast[] = [];
  private readonly patches: { x: number; y: number }[] = [];

  constructor(world: WorldMap) {
    const clear = (x: number, y: number) => {
      for (let dy = -ROAM.y; dy <= ROAM.y; dy++)
        for (let dx = -ROAM.x - 1; dx <= ROAM.x + 1; dx++)
          if (!isLawn(world.terrain(x + dx, y + dy)) || !world.isWalkable(x + dx, y + dy)) return false;
      return true;
    };
    for (const herd of world.data.herds) {
      const free: { x: number; y: number; order: number }[] = [];
      for (let y = herd.y - SPREAD; y <= herd.y + SPREAD; y++)
        for (let x = herd.x - SPREAD; x <= herd.x + SPREAD; x++)
          if (Math.hypot(x - herd.x, y - herd.y) <= SPREAD && clear(x, y)) free.push({ x, y, order: hash(x, y) });
      free.sort((a, b) => a.order - b.order);
      const own: { x: number; y: number }[] = [];
      for (const spot of free) {
        if (own.length === herd.count) break;
        if (own.every((o) => Math.hypot(o.x - spot.x, (o.y - spot.y) * 1.6) >= GAP)) own.push(spot);
      }
      for (const spot of own) {
        this.beasts.push({ kind: herd.kind, id: this.beasts.length, x: spot.x, y: spot.y, left: true, doing: 'stand' });
        this.patches.push(spot);
      }
    }
  }

  update(now: number): void {
    this.beasts.forEach((b, i) => {
      const clock = now / EVERY + hash(i, 1);
      const turn = Math.floor(clock);
      const since = ((clock - turn) * EVERY) / 1000;
      const spot = (n: number) => ({
        x: this.patches[i].x + 0.5 + (hash(n, i * 2 + 10) * 2 - 1) * ROAM.x,
        y: this.patches[i].y + 0.5 + (hash(n, i * 2 + 11) * 2 - 1) * ROAM.y,
      });
      const [from, to] = [spot(turn - 1), spot(turn)];
      const lasts = Math.hypot(to.x - from.x, to.y - from.y) / PACE;
      const done = Math.min(1, since / lasts);
      b.x = from.x + (to.x - from.x) * done;
      b.y = from.y + (to.y - from.y) * done;
      b.left = to.x < from.x;
      // Now and then they raise their heads to look around
      b.doing = done < 1 ? 'walk' : Math.floor(since / 3 + i) % 4 === 0 ? 'stand' : 'graze';
    });
  }

  /** Is there an animal on that tile? */
  covers(x: number, y: number): boolean {
    return this.beasts.some((b) => Math.abs(x + 0.5 - b.x) < HALF[b.kind].x + 0.3 && Math.abs(y + 0.5 - b.y) < HALF[b.kind].y + 0.3);
  }
}
