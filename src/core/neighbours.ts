import type { Direction } from './actor.ts';
import { DELTA } from './actor.ts';
import { Terrain, type WorldMap } from './map.ts';
import { hash, Route } from './route.ts';

/** Tiles per second: they are in no hurry. */
const PACE = 2.4;
/** Seconds they stay at each end of their walk. */
const REST = 12;
/** Tiles from someone at which they stop, and at which they say hello. */
const STOP = 1.3;
const HELLO = 2.5;
/** Seconds before the same one says hello again, and the longest they wait for whoever is in front. */
const AGAIN = 40;
const PATIENCE = 6;
/** Tiles they move aside from the middle of the edge of a road. */
const VERGE = 0.75;
/** Tiles between someone and their dog. */
const LEASH = 1.4;

const GREETINGS = [
  '¡Buenas!', '¡Buenes, ho!', '¿Qué tal? ¿De paseo?', 'Hoy hay buena ola, ¿eh?', 'Cuidado con los coches, que van como van.',
  'Voy al súper, que me cierran.', 'Esta tarde, una sidrina.', 'Dicen que mañana orbaya.', 'El torreón lleva ahí toda la vida.',
  'Como en Celorio, en ningún sitio.', '¿Bajas a la playa?', 'La marea está subiendo.', '¡Hasta luego!', 'Vengo de ver los barcos del puerto.',
  'El agua está fresquina.', 'Qué tranquilo se está aquí.',
];

export type Neighbour = {
  id: number;
  /** Top-left corner, in fractional tiles, like that of an Actor. */
  x: number;
  y: number;
  facing: Direction;
  moving: boolean;
  /** Tiles walked; used to alternate feet. */
  walked: number;
  /** Crossing a road, so cars must stop. */
  crossing: boolean;
  dog: { x: number; y: number; facing: Direction } | null;
};

/**
 * People of the village going for a walk. Like the cars, where they are depends only on the clock, except that they
 * stop for whoever gets in front of them.
 */
export class Neighbours {
  readonly people: Neighbour[];
  private readonly routes: Route[];
  private readonly state: { late: number; stopped: number; greeted: number }[];
  private readonly world: WorldMap;

  constructor(world: WorldMap, count: number) {
    this.world = world;
    this.routes = world.data.strolls.map((s) => new Route(s.map(([x, y]) => ({ x, y }))));
    this.people = Array.from({ length: this.routes.length ? count : 0 }, (_, id) => ({
      id, x: 0, y: 0, facing: 'down', moving: false, walked: 0, crossing: false, dog: id % 5 === 2 ? { x: 0, y: 0, facing: 'down' } : null,
    }));
    this.state = this.people.map(() => ({ late: 0, stopped: 0, greeted: -Infinity }));
  }

  /**
   * `players`: their tiles. `blocked`: is there a car there? `hello` is called when one of them greets a player.
   */
  update(ms: number, seconds: number, players: { x: number; y: number }[], blocked: (x: number, y: number) => boolean, hello: (id: number, text: string) => void): void {
    this.people.forEach((p, i) => {
      const state = this.state[i];
      const route = this.routes[i % this.routes.length];
      const d = DELTA[p.facing];
      const close = (q: { x: number; y: number }, reach: number) => Math.abs(q.x - p.x) < reach && Math.abs(q.y - p.y) < reach;
      const inFront = players.some((q) => close(q, STOP) && (q.x - p.x) * d.x + (q.y - p.y) * d.y > 0.3);
      const car = blocked(Math.round(p.x + d.x), Math.round(p.y + d.y));
      state.stopped = inFront ? state.stopped + seconds : 0;
      const wait = car || (inFront && state.stopped < PATIENCE);
      state.late = Math.max(0, state.late + (wait ? seconds : -seconds * 0.4));

      // There and back, with a rest at each end
      const walk = route.length / PACE;
      const cycle = 2 * (walk + REST);
      const time = ms / 1000 + hash(i, 7) * cycle - state.late;
      const now = ((time % cycle) + cycle) % cycle;
      const back = now >= walk + REST;
      const gone = Math.min(back ? now - walk - REST : now, walk);
      const spot = this.along(route, gone * PACE, back);
      p.moving = !wait && gone < walk;
      p.walked = gone * PACE;
      Object.assign(p, spot);
      const [tx, ty] = [Math.round(spot.x), Math.round(spot.y)];
      const n = DELTA[p.facing];
      p.crossing = [-1, 0, 1].every((s) => this.world.terrain(tx + n.y * s, ty + n.x * s) === Terrain.Asphalt);
      if (p.dog) Object.assign(p.dog, this.along(route, Math.max(0, gone * PACE - LEASH), back));

      if (players.length && ms / 1000 - state.greeted > AGAIN && close(players[0], HELLO)) {
        state.greeted = ms / 1000;
        hello(p.id, GREETINGS[Math.floor(hash(i, Math.floor(ms / 1000)) * GREETINGS.length)]);
      }
    });
  }

  /** Where one is after walking so much: on a road, along the verge. */
  private along(route: Route, distance: number, back: boolean) {
    const there = route.at(back ? route.length - distance : distance);
    const facing = back ? ({ up: 'down', down: 'up', left: 'right', right: 'left' } as const)[there.facing] : there.facing;
    const [x, y] = [Math.round(there.x), Math.round(there.y)];
    const d = DELTA[facing];
    if (this.world.terrain(x, y) !== Terrain.Asphalt) return { ...there, facing };
    const side = [1, -1].find((s) => this.world.terrain(x - d.y * s, y + d.x * s) !== Terrain.Asphalt && this.world.buildingIndex(x - d.y * s, y + d.x * s) < 0);
    return side ? { x: there.x - d.y * side * VERGE, y: there.y + d.x * side * VERGE, facing } : { ...there, facing };
  }
}
