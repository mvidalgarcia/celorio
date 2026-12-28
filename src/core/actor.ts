import type { WorldMap } from './map.ts';

export type Direction = 'up' | 'down' | 'left' | 'right';

export const DELTA: Record<Direction, { x: number; y: number }> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const TILES_PER_SECOND = 6;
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
  /** Pasos dados; sirve para alternar los pies. */
  steps = 0;
  private turning = 0;
  private readonly world: WorldMap;

  constructor(world: WorldMap, x: number, y: number) {
    this.world = world;
    this.x = x;
    this.y = y;
  }

  get moving(): boolean {
    return this.progress < 1;
  }

  /** Posición en tiles con decimales, para dibujar. */
  get position(): { x: number; y: number } {
    const d = DELTA[this.facing];
    const left = 1 - this.progress;
    return { x: this.x - d.x * left, y: this.y - d.y * left };
  }

  /** Aparece quieto en otro tile. */
  teleport(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.progress = 1;
  }

  update(seconds: number, want: Direction | null): void {
    let time = seconds;
    while (time > 0) {
      if (this.moving) {
        const needed = (1 - this.progress) / TILES_PER_SECOND;
        if (time < needed) {
          this.progress += time * TILES_PER_SECOND;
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
      if (!this.world.isWalkable(this.x + d.x, this.y + d.y)) return;
      this.x += d.x;
      this.y += d.y;
      this.progress = 0;
      this.steps++;
    }
  }
}
