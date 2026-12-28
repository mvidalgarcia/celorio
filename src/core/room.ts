import type { Vehicle } from './fleet.ts';
import type { WorldMap } from './map.ts';
import { MAX_PLAYERS, type Player, type State } from './protocol.ts';

/** Una sala: quién está y quién lleva cada bici o barca. No sabe nada de conexiones. */
export class Room {
  readonly players = new Map<string, Player>();
  vehicles: Vehicle[];
  private readonly world: WorldMap;

  constructor(world: WorldMap, vehicles?: Vehicle[]) {
    this.world = world;
    this.vehicles = vehicles ?? world.vehicles();
  }

  /** Null si está llena. */
  join(id: string, name: string, state: State): Player | null {
    if (this.players.size >= MAX_PLAYERS) return null;
    const used = new Set([...this.players.values()].map((p) => p.look));
    let look = 0;
    while (used.has(look)) look++;
    const player: Player = { id, name, look, state: this.onMap(state) };
    this.players.set(id, player);
    this.settle(player);
    return player;
  }

  /** Devuelve si ha cambiado alguna bici o barca de manos. */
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

  /** Tras un reinicio, suelta lo que figuraba a nombre de quien ya no está. */
  releaseAbsent(): void {
    for (const v of this.vehicles) if (v.by && !this.players.has(v.by)) v.by = null;
  }

  /** Devuelve a su sitio lo que nadie esté usando. */
  reset(): void {
    const home = this.world.vehicles();
    this.vehicles = this.vehicles.map((v) => (v.by ? v : (home.find((h) => h.id === v.id) ?? v)));
  }

  private onMap(state: State): State {
    const { width, height } = this.world.data;
    return { ...state, x: Math.min(state.x, width - 1), y: Math.min(state.y, height - 1) };
  }

  /** Aparca lo que ha soltado y le da lo que ha cogido. Si dos cogen lo mismo, gana quien llegó antes. */
  private settle(player: Player, drop: { x: number; y: number } = player.state): boolean {
    let changed = false;
    for (const v of this.vehicles) {
      if (v.by !== player.id || v.id === player.state.ride) continue;
      Object.assign(v, { by: null }, this.world.nearest(Math.min(drop.x, this.world.data.width - 1), Math.min(drop.y, this.world.data.height - 1), v.kind));
      changed = true;
    }
    if (player.state.ride === null) return changed;
    const wanted = this.vehicles.find((v) => v.id === player.state.ride && v.kind === player.state.travel);
    if (wanted?.by === player.id) return changed;
    if (!wanted || wanted.by) {
      // No es suyo: para los demás va a pie. Su navegador lo sabrá con la lista de vehículos.
      player.state = { ...player.state, travel: 'foot', ride: null };
      return true;
    }
    wanted.by = player.id;
    return true;
  }
}
