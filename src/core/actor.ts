import type { VehicleKind, WorldMap } from './map.ts';
import { isSand } from './map.ts';

export type Direction = 'up' | 'down' | 'left' | 'right';

export const DELTA: Record<Direction, { x: number; y: number }> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const TILES_PER_SECOND = { foot: 6, bike: 12, boat: 8 };
/** A bike is slower on sand, but always faster than walking. */
const BIKE_ON_SAND = 9;
/** A quick tap only turns the character, as in the classics. */
const TURN_SECONDS = 0.09;

/**
 * A character that moves tile by tile. It knows nothing about keyboards or graphics:
 * it can be driven by the local player or stand in for a remote one.
 */
export class Actor {
  /** Tile it occupies (while walking, already the destination). */
  x: number;
  y: number;
  facing: Direction = 'down';
  /** Progress of the current step, from 0 to 1. It is 1 when standing still. */
  progress = 1;
  /** How it is travelling right now. */
  travel: 'foot' | VehicleKind = 'foot';
  /** Speed multiplier. For the debug panel. */
  boost = 1;
  /** Goes through everything. For the debug panel. */
  ghost = false;
  /** Steps taken; used to alternate feet. */
  steps = 0;
  /** Jumps made: changes every time it moves without walking. */
  jumps = 0;
  private turning = 0;
  private from: { x: number; y: number };
  private readonly world: WorldMap;

  constructor(world: WorldMap, x: number, y: number) {
    this.world = world;
    this.x = x;
    this.y = y;
    this.from = { x, y };
  }

  get moving(): boolean {
    return this.progress < 1;
  }

  /** Position in fractional tiles, for drawing. */
  get position(): { x: number; y: number } {
    const left = 1 - this.progress;
    return { x: this.x + (this.from.x - this.x) * left, y: this.y + (this.from.y - this.y) * left };
  }

  /** Appears, standing still, on another tile. */
  teleport(x: number, y: number, travel = this.travel): void {
    this.x = x;
    this.y = y;
    this.travel = travel;
    this.progress = 1;
    this.jumps++;
  }

  /** Hops to a nearby tile to get on or off a vehicle. */
  hop(x: number, y: number, travel: 'foot' | VehicleKind): void {
    const [dx, dy] = [x - this.position.x, y - this.position.y];
    if (dx || dy) this.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    this.slide(x, y);
    this.travel = travel;
  }

  /** Moves to another tile without turning, in the time of one step. */
  slide(x: number, y: number): void {
    const { position } = this;
    this.from = position;
    this.x = x;
    this.y = y;
    this.progress = x === position.x && y === position.y ? 1 : 0;
    this.jumps++;
  }

  private get speed(): number {
    const slow = this.travel === 'bike' && isSand(this.world.terrain(this.x, this.y));
    return (slow ? BIKE_ON_SAND : TILES_PER_SECOND[this.travel]) * this.boost;
  }

  update(seconds: number, want: Direction | null): void {
    let time = seconds;
    while (time > 0) {
      if (this.moving) {
        const needed = (1 - this.progress) / this.speed;
        if (time < needed) {
          this.progress += time * this.speed;
          return;
        }
        this.progress = 1;
        time -= needed;
        // When chaining steps it turns without pausing.
        if (want) this.facing = want;
      }
      if (!want) {
        this.turning = 0;
        return;
      }
      if (want !== this.facing) {
        this.facing = want;
        this.turning = TURN_SECONDS;
      }
      if (this.turning > 0) {
        const wait = Math.min(time, this.turning);
        this.turning -= wait;
        time -= wait;
        if (this.turning > 0 || time <= 0) return;
      }
      const d = DELTA[want];
      const next = { x: this.x + d.x, y: this.y + d.y };
      if (!(this.ghost ? this.world.inside(next.x, next.y) : this.world.allows(next.x, next.y, this.travel))) return;
      this.from = { x: this.x, y: this.y };
      this.x += d.x;
      this.y += d.y;
      this.progress = 0;
      this.steps++;
    }
  }
}
