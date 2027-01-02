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

/** What they say anywhere: the Spanish of Asturias, with a word of Asturian only now and then. */
const ANYWHERE = [
  '¡Buenas!', '¡Hombre, cuánto tiempo!', '¿Qué hay, ho?', '¿Qué tal? ¿De paseo?', '¿Y tú de quién eres?',
  '¡Es lo que hay!', 'Aquí estamos, tirandín.', '¡Hombre, tú por aquí!', '¡Venga, hasta luego!', '¡Vamos tirando!', '¡Madre mía, qué cuesta!',
  'Cuidado con los coches, que van como van.', 'Voy al súper, que me cierran.', 'Esta tarde, una sidrina.', 'Qué prestoso es esto, ¿eh?',
  'Coge una chaquetina, que refresca.',
  'Como en Celorio, en ningún sitio.', 'Qué tranquilo se está aquí.', 'Me alegro mucho de verte.', 'Hombre, claro.',
  'Estoy fartuco. ¡Vaya fabada!', 'Comí un cachopo como una sábana.', 'Ánimo, que ya queda poco.', 'Tengo un hambre que no veo.',
  '¡Puxa Asturies!', '¡Ay, qué viejo estoy!', 'Ese coche está mal aparcado.', 'No corras tanto, guaje.',
  'Voy para casa, que se me quema el pote.', 'A ver si echamos una partida a la llave.', 'En agosto esto se pone hasta arriba.',
];
/** What they say when it does not rain, and when it does. */
const DRY = ['Dicen que mañana orbaya.', 'Está nublado, pero abre, ya verás.', 'Hoy se ven los Picos. Mañana llueve.', '¡Qué buen día hace!'];
const RAINING = [
  'Está cayendo un orbayu fino que cala.', '¡Madre mía, qué manera de llover!', '¿Y el paraguas?', 'Esto no es llover, es orbayar.', '¡Te vas a poner pingando!',
  'Por eso está todo tan verde.', 'Con esta agua, a la sidrería.', 'A ver si escampa, que tengo la ropa tendida.',
];
/** By the sea, with the tide coming in and going out. */
const RISING = ['La marea está subiendo, recoge la toalla.', '¡Ojo, que sube la mar!', 'Con pleamar queda poca playa.'];
const FALLING = ['La marea está bajando.', 'Con marea baja voy yo a por llámpares.', 'Cuando baja la mar, ¡vaya playona!'];
const MORNING = ['¡Buenos días!', '¿Ya desayunaste?', 'Voy por el pan, que luego no queda.', 'Madrugaste, ¿eh?'];
const AFTERNOON = ['¡Buenas tardes!', 'Vengo de echar la siestina.', '¿Merendaste ya?', 'Ya pasó la hora del vermú, pero sidra siempre hay.'];
const NIGHT = ['¡Buenas noches!', '¿A estas horas por ahí?', 'Voy para la cama, que mañana hay que madrugar.', 'Mira qué guapa está la luna.'];
const WITH_DOG = ['Tranquilo, que el perro no hace nada.', 'El perrín quiere jugar.', 'Es más bueno que el pan, acarícialo.', 'Me saca él a mí de paseo.'];
/** What they say near some places. */
const NEAR: Record<string, string[]> = {
  beach: ['Hoy hay buena ola, ¿eh?', '¿Bajas a la playa?', 'El agua está fresquina.', '¿Fría? ¡Qué va, ho, métete!', 'Échate crema, que estás como un cangrejo.'],
  church: ['Por San Juan se planta aquí la hoguera.', 'Entra a la iglesia, que está abierta.', 'Aquí había monjes hace mil años.', 'Mira la bóveda cuando entres.'],
  port: ['Vengo de ver los barcos del puerto.', 'Hoy la mar está picada.', 'Antes salían de aquí muchas lanchas.', '¿Picaron? Yo, ni uno.'],
  bar: ['¿Echamos un culín?', 'Pon ahí una de sidra, ¡y escánciala bien!', 'Unos calamarinos y para adelante.', 'Esta ronda es mía.'],
  tower: ['El torreón lleva ahí toda la vida.'],
};
/** Which places of the map are of each of those kinds. */
const KIND: [RegExp, string][] = [
  [/playa|chiringuito/i, 'beach'], [/iglesia/i, 'church'], [/puerto/i, 'port'], [/torre/i, 'tower'],
  [/bar|villamar|kiosko|tábanu|cancelas|chiringuito/i, 'bar'],
];
/** Tiles around a place where it is talked about. */
const AROUND = 32;
/** Greetings in a row that are all different. */
const MEMORY = 20;

/** What someone could say there, at that hour. What belongs to the place or the hour comes up as often as the rest. */
export function phrases(near: string[], hour: number, dog: boolean, raining = false, rising?: boolean): string[] {
  const tide = near.includes('beach') && rising !== undefined ? (rising ? RISING : FALLING) : [];
  const special = [...tide, ...near.flatMap((n) => NEAR[n] ?? []), ...(hour < 6 || hour >= 21 ? NIGHT : hour < 13 ? MORNING : AFTERNOON), ...(dog ? WITH_DOG : []), ...(raining ? RAINING : [])];
  return [...ANYWHERE, ...(raining ? [] : DRY), ...special, ...special];
}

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
  /** They talk about it. */
  raining = false;
  /** Is the tide coming in? */
  rising: boolean | undefined;
  private readonly routes: Route[];
  private readonly state: { late: number; stopped: number; greeted: number }[];
  private readonly world: WorldMap;
  /** The last things heard, so as not to repeat them. */
  private said: string[] = [];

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
        const near = this.world.data.places.filter((q) => Math.hypot(q.x - p.x, q.y - p.y) < AROUND);
        const kinds = KIND.filter(([name]) => near.some((q) => name.test(q.name))).map(([, kind]) => kind);
        const list = phrases(kinds, new Date(ms).getHours(), !!p.dog, this.raining, this.rising).filter((text) => !this.said.includes(text));
        const text = list[Math.floor(hash(i, Math.floor(ms / 1000)) * list.length)];
        this.said = [...this.said, text].slice(-MEMORY);
        hello(p.id, text);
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
