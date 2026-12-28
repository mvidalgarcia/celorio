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
/** En la arena la bici va más lenta, pero siempre más rápida que andando. */
const BIKE_ON_SAND = 9;
/** Un toque corto solo gira al personaje, como en los juegos clásicos. */
const TURN_SECONDS = 0.09;

/**
 * Un personaje que camina de tile en tile. No sabe nada de teclado ni de gráficos:
 * quien lo mueva puede ser el jugador local o, más adelante, uno remoto.
 */
export class Actor {
  /** Tile que ocupa (al andar, ya es el de destino). */
  x: number;
  y: number;
  facing: Direction = 'down';
  /** Avance del paso actual, de 0 a 1. Vale 1 si está quieto. */
  progress = 1;
  /** Cómo se mueve ahora. */
  travel: 'foot' | VehicleKind = 'foot';
  /** Multiplica la velocidad. Para el panel de debug. */
  boost = 1;
  /** Atraviesa todo. Para el panel de debug. */
  ghost = false;
  /** Pasos dados; sirve para alternar los pies. */
  steps = 0;
  /** Saltos dados: cambia cada vez que se mueve sin andar. */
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

  /** Posición en tiles con decimales, para dibujar. */
  get position(): { x: number; y: number } {
    const left = 1 - this.progress;
    return { x: this.x + (this.from.x - this.x) * left, y: this.y + (this.from.y - this.y) * left };
  }

  /** Aparece quieto en otro tile. */
  teleport(x: number, y: number, travel = this.travel): void {
    this.x = x;
    this.y = y;
    this.travel = travel;
    this.progress = 1;
    this.jumps++;
  }

  /** Salta a un tile cercano para subir a un vehículo o bajar de él. */
  hop(x: number, y: number, travel: 'foot' | VehicleKind): void {
    const [dx, dy] = [x - this.position.x, y - this.position.y];
    if (dx || dy) this.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    this.slide(x, y);
    this.travel = travel;
  }

  /** Va a otro tile sin girarse, en lo que dura un paso. */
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
        // Al encadenar pasos se gira sin pausa.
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
