import type { Actor } from '../core/actor.ts';
import { toast } from './toast.ts';

/** Explains how to surf the first time the player gets into the water with a board. */
export class SurfHint {
  private shown = false;

  update(player: Actor) {
    if (this.shown || !player.afloat) return;
    this.shown = true;
    toast('Rema mar adentro y, cuando venga una ola, gira hacia la playa: te llevará. A los lados, la recorres; hacia arriba, la sueltas.', 9000);
  }
}
