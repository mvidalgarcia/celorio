import type { VehicleKind, WorldMap } from './map.ts';
import { isLawn, isSand, Terrain } from './map.ts';

export type Direction = 'up' | 'down' | 'left' | 'right';

export const DELTA: Record<Direction, { x: number; y: number }> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

/** With a surfboard, on land: under the arm. */
const TILES_PER_SECOND = { foot: 6, bike: 12, boat: 8, surf: 6 };
const PADDLING = 4.5;
const SWIMMING = 3.2;
/** Waves roll towards the south, and whoever rides one goes with it. */
export const WAVE_SPEED = 6;
/** A bike is slower on sand and grass, but always faster than walking. */
const BIKE_OFF_ROAD = 9;
/** A quick tap only turns the character, as in the classics. */
const TURN_SECONDS = 0.09;

/** How much faster than rowing an outboard motor goes. */
const MOTOR = 1.8;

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
  /** Something that moves and is in the way: a car. */
  obstacle: (x: number, y: number) => boolean = () => false;
  /** Goes through everything. For the debug panel. */
  ghost = false;
  /** Riding a wave: it carries the surfer, who can only steer. See `Swell`. */
  wave = false;
  /** Slight correction to stay level with the wave. */
  pace = 1;
  /** Place in a boat somebody else rows; 0 for everybody else. */
  seat = 0;
  /** The boat it is in has an outboard motor. */
  motor = false;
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

  /** In the sea with nothing to float on. */
  get swimming(): boolean {
    return this.travel === 'foot' && this.world.terrain(this.x, this.y) === Terrain.Sea;
  }

  /** On a surfboard in the water. */
  get afloat(): boolean {
    return this.travel === 'surf' && this.world.terrain(this.x, this.y) === Terrain.Sea;
  }

  /** Where a wave can pick them up. */
  get inWaves(): boolean {
    return this.afloat && this.world.hasWaves(this.x, this.y);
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
    this.wave = false;
    this.progress = 1;
    this.jumps++;
  }

  /** Goes wherever the one rowing goes. */
  follow(rower: Actor, seat: number): void {
    this.x = rower.x;
    this.y = rower.y;
    this.from = { ...rower.from };
    this.progress = rower.progress;
    this.facing = rower.facing;
    this.seat = seat;
  }

  /** Hops to a nearby tile to get on or off a vehicle. */
  hop(x: number, y: number, travel: 'foot' | VehicleKind): void {
    const [dx, dy] = [x - this.position.x, y - this.position.y];
    if (dx || dy) this.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    this.slide(x, y);
    this.wave = false;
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
    if (this.wave) return WAVE_SPEED * this.pace;
    if (this.afloat) return PADDLING * this.boost;
    if (this.swimming) return SWIMMING * this.boost;
    const slow = this.travel === 'bike' && [isSand, isLawn].some((soft) => soft(this.world.terrain(this.x, this.y)));
    if (this.travel === 'boat' && this.motor) return TILES_PER_SECOND.boat * MOTOR * this.boost;
    return (slow ? BIKE_OFF_ROAD : TILES_PER_SECOND[this.travel]) * this.boost;
  }

  /** One more tile with the wave, straight or diagonally. False if the ride is over. */
  private ride(want: Direction | null): boolean {
    if (want === 'up') return false;
    const aside = want ? DELTA[want].x : 0;
    const dx = [aside, 0].find((d) => this.world.allows(this.x + d, this.y + 1, 'boat'));
    if (dx === undefined) return false;
    this.facing = (dx && want) || 'down';
    this.step(dx, 1);
    return true;
  }

  private step(dx: number, dy: number): void {
    this.from = { x: this.x, y: this.y };
    this.x += dx;
    this.y += dy;
    this.progress = 0;
    this.steps++;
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
      if (this.wave) {
        if (this.ride(want)) continue;
        this.wave = false;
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
      const free = this.ghost
        ? this.world.inside(next.x, next.y)
        : this.swimming
          ? this.world.swims(this, next)
          : this.world.steps(this, next, this.travel) || (this.travel === 'foot' && this.world.swims(this, next));
      if (!free) return;
      if (!this.ghost && this.obstacle(next.x, next.y) && !this.obstacle(this.x, this.y)) return;
      this.step(d.x, d.y);
    }
  }
}
