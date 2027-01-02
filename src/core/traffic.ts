import { type Direction, DELTA } from './actor.ts';
import type { Drive, WorldMap } from './map.ts';
import { hash, Route } from './route.ts';

/** Tiles per second. */
const SPEED = 9;
const ACCELERATION = 24;
/** Tiles a car leaves with what is in front of it, from its middle. */
const SIGHT = 4.2;
/** Half the width of what it may run over, in tiles. */
const ASIDE = 1.1;
/** Seconds between the end of the longest way and the next trip of the same car. */
const REST = 4;
/** Half its length and half its width, in tiles, for those on foot. */
const HALF = { long: 1.35, wide: 0.7 };

export type Car = {
  id: number;
  /** Middle of the car, in tiles. */
  x: number;
  y: number;
  facing: Direction;
  /** Is it on its way, or waiting for its next trip? */
  out: boolean;
  /** Seconds it has been stopped by someone in front. */
  waiting: number;
};

/** The way of a car along its lane, on the right. */
export function laneOf(drive: Drive): Route {
  const points: { x: number; y: number }[] = [];
  const sides = drive.slice(1).map(([x, y], i) => {
    const [fx, fy, wide] = drive[i];
    const [dx, dy] = [Math.sign(x - fx), Math.sign(y - fy)];
    // The line of a street three tiles wide goes through the middle of a tile; if it is four, between two
    const middle = wide % 2 ? 0.5 : 0;
    return { upright: dx === 0, x: fx + middle - (dy * wide) / 4, y: fy + middle + (dx * wide) / 4 };
  });
  drive.forEach(([x, y], i) => {
    const [before, after] = [sides[i - 1], sides[i]];
    if (!before || !after) {
      const s = before ?? after;
      points.push(s.upright ? { x: s.x, y: y ? y + 1 : 0 } : { x: x ? x + 1 : 0, y: s.y });
    } else if (before.upright === after.upright) points.push(before.upright ? { x: before.x, y } : { x, y: before.y }, before.upright ? { x: after.x, y } : { x, y: after.y });
    else points.push(before.upright ? { x: before.x, y: after.y } : { x: after.x, y: before.y });
  });
  return new Route(points);
}

/**
 * Cars that cross the village. Their trips depend only on the clock, so everyone in a room sees the same ones; but each
 * browser makes them wait for whoever it sees in front of them, and then they make up for the delay.
 */
export class Traffic {
  readonly cars: Car[];
  private readonly state: { trip: number; late: number; speed: number }[];
  private readonly lanes: Route[];
  private readonly cycle: number;

  constructor(world: WorldMap, count: number) {
    this.lanes = world.data.drives.map(laneOf);
    this.cycle = Math.max(0, ...this.lanes.map((l) => l.length)) / SPEED + REST;
    this.cars = Array.from({ length: this.lanes.length ? count : 0 }, (_, id) => ({ id, x: 0, y: 0, facing: 'down', out: false, waiting: 0 }));
    this.state = this.cars.map(() => ({ trip: NaN, late: 0, speed: SPEED }));
  }

  /** `people`: middle of everyone who may be in the way, in tiles. */
  update(ms: number, seconds: number, people: { x: number; y: number }[]): void {
    this.cars.forEach((car, i) => {
      const state = this.state[i];
      const time = ms / 1000 + (i / this.cars.length) * this.cycle;
      const trip = Math.floor(time / this.cycle);
      if (trip !== state.trip) Object.assign(state, { trip, late: 0, speed: SPEED });
      const lane = this.lanes[Math.floor(hash(i, trip) * this.lanes.length)];
      const blocked = car.out && (people.some((p) => this.ahead(car, p)) || this.cars.some((o) => o !== car && o.out && this.givesWay(car, o)));
      const wanted = blocked ? 0 : state.late > 0 ? SPEED * 1.3 : SPEED;
      const change = ACCELERATION * seconds * (blocked ? 3 : 1);
      state.speed += Math.min(Math.max(wanted - state.speed, -change), change);
      state.late = Math.max(0, state.late + (SPEED - state.speed) * seconds);
      const distance = (time - trip * this.cycle) * SPEED - state.late;
      car.waiting = blocked ? car.waiting + seconds : 0;
      car.out = distance < lane.length;
      Object.assign(car, lane.at(distance));
    });
  }

  /** Would someone standing on that tile be under a car? */
  covers(x: number, y: number): boolean {
    return this.cars.some((c) => {
      const upright = DELTA[c.facing].x === 0;
      const [w, h] = upright ? [HALF.wide, HALF.long] : [HALF.long, HALF.wide];
      return c.out && Math.abs(x + 0.5 - c.x) < w + 0.3 && Math.abs(y + 0.5 - c.y) < h + 0.3;
    });
  }

  private ahead(car: Car, p: { x: number; y: number }, sight = SIGHT): boolean {
    const d = DELTA[car.facing];
    const front = (p.x - car.x) * d.x + (p.y - car.y) * d.y;
    const aside = Math.abs((p.x - car.x) * d.y) + Math.abs((p.y - car.y) * d.x);
    return front > 0.5 && front < sight && aside < ASIDE;
  }

  /** Keeps its distance from the car in front, and at a junction the one with the higher number waits. */
  private givesWay(car: Car, other: Car): boolean {
    if (car.facing === other.facing) return this.ahead(car, other, SIGHT + 0.4);
    const [a, b] = [DELTA[car.facing], DELTA[other.facing]];
    const facing = a.x * b.x + a.y * b.y < 0;
    return !facing && other.id < car.id && this.ahead(car, other, SIGHT + 1);
  }
}
