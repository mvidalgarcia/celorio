import { Actor, type Direction } from './actor.ts';
import type { WorldMap } from './map.ts';
import type { State } from './protocol.ts';

/** From this distance on, in tiles, it appears straight at its position. */
const FAR = 4;

/** Another player: walks on its own from the last thing known about it, corrected by every update. */
export class RemoteActor {
  readonly actor: Actor;
  private want: Direction | null = null;

  constructor(world: WorldMap, state: State) {
    this.actor = new Actor(world, state.x, state.y);
    this.apply(state);
  }

  apply(state: State): void {
    const { actor } = this;
    const away = Math.max(Math.abs(actor.x - state.x), Math.abs(actor.y - state.y));
    if (away >= FAR) actor.teleport(state.x, state.y, state.travel);
    else if (away > 0 || actor.travel !== state.travel) actor.slide(state.x, state.y);
    actor.travel = state.travel;
    actor.facing = state.facing;
    actor.boost = state.boost;
    actor.ghost = state.ghost;
    actor.wave = state.wave;
    this.want = state.want;
  }

  update(seconds: number): void {
    this.actor.update(seconds, this.want);
  }
}
