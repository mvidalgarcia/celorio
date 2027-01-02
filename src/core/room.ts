import { BOAT_SEATS, type Vehicle } from './fleet.ts';
import type { WorldMap } from './map.ts';
import { HEARING, HEARING_MARGIN, MAX_PLAYERS, within, type Player, type State } from './protocol.ts';

/** A room: who is in it and who is using each bike, boat or surfboard. It knows nothing about connections. */
export class Room {
  readonly players = new Map<string, Player>();
  vehicles: Vehicle[];
  private readonly world: WorldMap;

  /** `saved`: how things were before a restart; anything new on the map since then is at its place. */
  constructor(world: WorldMap, saved?: Vehicle[]) {
    this.world = world;
    this.vehicles = world.vehicles().map((v) => saved?.find((s) => s.id === v.id) ?? v);
  }

  /** Null if it is full. */
  join(id: string, name: string, look: number, state: State): Player | null {
    if (this.players.size >= MAX_PLAYERS) return null;
    const player: Player = { id, name, look, state: this.onMap(state) };
    this.players.set(id, player);
    this.settle(player);
    return player;
  }

  /** Returns whether any bike, boat or surfboard has changed hands. */
  update(id: string, state: State, drop?: { x: number; y: number }): boolean {
    const player = this.players.get(id);
    if (!player) return false;
    const before = player.state;
    player.state = this.onMap(state);
    return this.settle(player, drop ?? before);
  }

  leave(id: string): boolean {
    const player = this.players.get(id);
    if (!player) return false;
    this.players.delete(id);
    player.state = { ...player.state, ride: null };
    return this.settle(player);
  }

  /** Who else might hear that player. */
  near(id: string): Set<string> {
    const from = this.players.get(id);
    const others = from ? [...this.players.values()].filter((p) => p !== from && within(HEARING + HEARING_MARGIN, p.state, from.state)) : [];
    return new Set(others.map((p) => p.id));
  }

  /** After a restart, releases whatever belonged to someone who is no longer here. */
  releaseAbsent(): void {
    for (const v of this.vehicles) if (v.by && !this.players.has(v.by)) v.by = null;
  }

  /** Puts back whatever nobody is using. */
  reset(): void {
    const home = this.world.vehicles();
    this.vehicles = this.vehicles.map((v) => (v.by ? v : (home.find((h) => h.id === v.id) ?? v)));
  }

  /** The others in that boat. */
  private inside(id: number, but: Player): Player[] {
    return [...this.players.values()].filter((p) => p !== but && p.state.ride === id);
  }

  private onMap(state: State): State {
    const { width, height } = this.world.data;
    return { ...state, x: Math.min(state.x, width - 1), y: Math.min(state.y, height - 1) };
  }

  /** Parks what the player dropped and hands over what they took. If two want the same one, first come first served. */
  private settle(player: Player, drop: { x: number; y: number } = player.state): boolean {
    let changed = false;
    for (const v of this.vehicles) {
      if (v.by !== player.id || v.id === player.state.ride) continue;
      changed = true;
      // A boat with somebody else in it is theirs now
      const mate = this.inside(v.id, player)[0];
      if (mate) v.by = mate.id;
      else Object.assign(v, { by: null }, this.world.parking(Math.min(drop.x, this.world.data.width - 1), Math.min(drop.y, this.world.data.height - 1), v.kind));
    }
    if (player.state.ride === null) return changed;
    const wanted = this.vehicles.find((v) => v.id === player.state.ride && v.kind === player.state.travel);
    if (wanted?.by === player.id) {
      // Passengers go along, even though they say nothing
      const { x, y, facing } = player.state;
      for (const mate of this.inside(wanted.id, player)) mate.state = { ...mate.state, x, y, facing };
      return changed;
    }
    const full = wanted?.by && (wanted.kind !== 'boat' || this.inside(wanted.id, player).length >= BOAT_SEATS);
    if (!wanted || full) {
      // It is not theirs: to everyone else they are on foot. Their browser finds out from the vehicle list.
      player.state = { ...player.state, travel: 'foot', ride: null };
      return true;
    }
    if (wanted.by) return changed; // a passenger
    wanted.by = player.id;
    return true;
  }
}
