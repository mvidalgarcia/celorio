import { type Actor, type Direction, WAVE_SPEED } from './actor.ts';

/** Tiles between one wave and the next. */
const SPACING = 15;
/** Each wave is broken into stretches, at most one in every so many tiles. */
const BLOCK = 26;
const SHORTEST = 15;
/** From how far, in tiles, a wave picks up a surfer, and how far it can get from one before losing them. */
const CATCH = 0.5;
const LOSE = 1.5;

/** Stable pseudo-random: the same wave is the same for everyone. */
function hash(a: number, b: number): number {
  let h = Math.imul(a + 7919, 374761393) ^ Math.imul(b + 104729, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** A stretch of a wave: its crest is at `y`, in fractional tiles, from column `x0` to `x1`. */
export type Crest = { y: number; x0: number; x1: number };

/**
 * The waves, which roll south from the open sea. They depend only on the clock, so everyone in a room sees the
 * same ones without exchanging messages.
 */
export class Swell {
  /** How far the waves have travelled, in tiles. */
  private travelled = 0;

  setTime(ms: number): void {
    this.travelled = (ms / 1000) * WAVE_SPEED;
  }

  /** Stretches within an area, in tiles. Land, and the calm water behind it, are not taken into account. */
  crests(left: number, top: number, right: number, bottom: number): Crest[] {
    const found: Crest[] = [];
    for (let n = Math.ceil((this.travelled - bottom) / SPACING); n * SPACING <= this.travelled - top; n++) {
      // Each wave is divided at different places, so that no column is left with fewer of them
      const shift = Math.floor(hash(n, -1) * BLOCK);
      for (let block = Math.floor((left - shift) / BLOCK); block * BLOCK + shift <= right; block++) {
        if (hash(n, block) < 0.1) continue;
        const wide = SHORTEST + Math.floor(hash(n, block + 1000) * (BLOCK - SHORTEST));
        const x0 = block * BLOCK + shift + Math.floor(hash(n, block + 2000) * (BLOCK - wide + 1));
        const x1 = x0 + wide - 1;
        if (x1 >= left && x0 <= right) found.push({ y: this.travelled - n * SPACING, x0, x1 });
      }
    }
    return found;
  }

  /**
   * Puts this browser's player on a wave when it reaches them, unless they are heading out to sea, and takes them
   * off when they get away from it. Others are told through `State.wave`. Call it before moving the player.
   */
  carry(actor: Actor, want: Direction | null): void {
    const reach = actor.wave ? LOSE : CATCH;
    const { y } = actor.position;
    const crest = actor.inWaves ? this.crests(actor.x, y - reach, actor.x, y + reach)[0] : undefined;
    if (!crest) actor.wave = false;
    else if (!actor.wave) actor.wave = actor.facing !== 'up' && want !== 'up';
    actor.pace = crest ? 1 + Math.min(Math.max(crest.y - y, -0.5), 0.5) : 1;
  }
}
