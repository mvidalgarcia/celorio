import type { Actor, Direction } from './actor.ts';
import type { Interior } from './interiors.ts';
import type { VehicleKind, WorldMap } from './map.ts';

/** `by`: who is using it; null when parked at (x, y). */
export type Vehicle = { id: number; kind: VehicleKind; x: number; y: number; by: string | null };
export type Travel = 'foot' | VehicleKind;

/** Reach, in tiles, for boarding something parked or hopping from the boat to land. */
const REACH: Record<VehicleKind, number> = { bike: 1, boat: 2, surf: 1 };
const TAKE: Record<VehicleKind, string> = { bike: 'Coger la bici', boat: 'Subir a la barca', surf: 'Coger la tabla' };

export type Action = { label: string; run: () => void };

/** The bikes, boats and surfboards on the map, and the rules for this browser's player to take and leave them. */
export class Fleet {
  private vehicles: Vehicle[];
  /** This player's id in the room; irrelevant when playing alone. */
  private me = 'me';
  /** Last place something was left, still to be reported to the room. */
  private dropped: { x: number; y: number } | null = null;
  private readonly world: WorldMap;

  constructor(world: WorldMap) {
    this.world = world;
    this.vehicles = world.vehicles();
  }

  /** Those nobody is using, where the tide has left them. */
  get parked(): Vehicle[] {
    return this.vehicles.filter((v) => !v.by).map((v) => {
      const at = this.world.drift(v.x, v.y, v.kind === 'boat');
      return at.x === v.x && at.y === v.y ? v : { ...v, ...at };
    });
  }

  private take(id: number) {
    this.vehicles.find((v) => v.id === id)!.by = this.me;
  }

  get riding(): Vehicle | null {
    return this.vehicles.find((v) => v.by === this.me) ?? null;
  }

  takeDrop(): { x: number; y: number } | undefined {
    const drop = this.dropped ?? undefined;
    this.dropped = null;
    return drop;
  }

  /** What the character can do where it stands, or null. */
  action(actor: Actor): Action | null {
    if (actor.travel === 'bike') return { label: 'Dejar la bici', run: () => this.leave(actor, actor.x, actor.y) };
    if (actor.travel === 'surf')
      return actor.afloat ? null : { label: 'Dejar la tabla', run: () => this.leave(actor, actor.x, actor.y) };
    if (actor.travel === 'boat') {
      const shore = this.world.nearest(actor.x, actor.y, 'foot', REACH.boat);
      if (!shore) return { label: 'Tirarse al agua', run: () => this.leave(actor, actor.x, actor.y) };
      return { label: 'Bajar a tierra', run: () => this.leave(actor, shore.x, shore.y) };
    }
    const room = this.world.interiorAt(actor.x, actor.y);
    if (room) return actor.x === room.inside.x && actor.y === room.inside.y ? { label: 'Salir', run: () => this.cross(actor, room) } : null;
    const door = this.world.data.interiors.find((r) => r.outside.x === actor.x && r.outside.y === actor.y);
    if (door) return { label: door.enter, run: () => this.cross(actor, door) };
    const gate = this.world.throughGate(actor.x, actor.y);
    if (gate) return { label: 'Abrir la puerta', run: () => actor.hop(gate.x, gate.y, 'foot') };
    const near = this.parked
      .map((v) => ({ v, away: Math.max(Math.abs(v.x - actor.x), Math.abs(v.y - actor.y)) }))
      .filter(({ v, away }) => away <= REACH[v.kind])
      .sort((a, b) => a.away - b.away)[0]?.v;
    if (!near) return null;
    return {
      label: TAKE[near.kind],
      run: () => {
        this.take(near.id);
        actor.hop(near.x, near.y, near.kind);
      },
    };
  }

  /** In or out of a building, by its door. */
  private cross(actor: Actor, room: Interior) {
    const out = this.world.interiorAt(actor.x, actor.y) === room;
    const to = out ? room.outside : room.inside;
    actor.facing = out ? 'down' : 'up';
    actor.teleport(to.x, to.y, 'foot');
  }

  /** Walking into a door also goes through it. */
  push(actor: Actor, want: Direction | null): void {
    if (actor.travel !== 'foot' || actor.moving || !want) return;
    const gate = this.world.throughGate(actor.x, actor.y);
    if (gate?.way === want) return actor.hop(gate.x, gate.y, 'foot');
    const inside = this.world.interiorAt(actor.x, actor.y);
    if (inside ? want === 'down' && actor.x === inside.inside.x && actor.y === inside.inside.y : want === 'up') {
      const room = inside ?? this.world.data.interiors.find((r) => r.outside.x === actor.x && r.outside.y === actor.y);
      if (room) return this.cross(actor, room);
    }
  }

  /** Parks whatever it is using and continues on foot at the given tile. */
  private leave(actor: Actor, x: number, y: number) {
    this.drop(actor);
    actor.hop(x, y, 'foot');
  }

  private drop(actor: Actor) {
    const { riding } = this;
    if (!riding) return;
    // Going through walls can lead somewhere nobody could reach it.
    Object.assign(riding, { by: null }, this.world.parking(actor.x, actor.y, riding.kind));
    this.dropped = { x: riding.x, y: riding.y };
  }

  /** Appears at the nearest valid spot, on foot or already on board. For the debug panel. */
  place(actor: Actor, x: number, y: number, travel: Travel): void {
    if (travel !== actor.travel) {
      this.drop(actor);
      if (travel !== 'foot') {
        const free = this.parked.find((v) => v.kind === travel);
        if (free) this.take(free.id);
        else travel = 'foot'; // everyone else has them
      }
    }
    const spot = this.world.nearest(x, y, travel);
    if (spot) actor.teleport(spot.x, spot.y, travel);
  }

  /** Parked vehicles go back to their place; the character ends up on foot. */
  reset(actor: Actor): void {
    this.place(actor, actor.x, actor.y, 'foot');
    const home = this.world.vehicles();
    this.vehicles = this.vehicles.map((v) => (v.by ? v : home.find((h) => h.id === v.id)!));
  }

  /** On entering a room: whatever the player is using moves to their new id. */
  enter(me: string): void {
    const { riding } = this;
    this.me = me;
    if (riding) riding.by = me;
  }

  /** On leaving the room: back to playing alone, with everything as at the start. */
  exit(actor: Actor): void {
    this.place(actor, actor.x, actor.y, 'foot');
    this.dropped = null;
    this.vehicles = this.world.vehicles();
  }

  /**
   * List sent by the room. It may lag slightly behind what was just taken or left here,
   * so the local state is kept unless someone else got there first.
   */
  sync(list: Vehicle[], actor: Actor): void {
    const mine = this.riding;
    const local = this.vehicles;
    this.vehicles = list.map((v) => {
      if (v.id === mine?.id) return v.by && v.by !== this.me ? v : { ...v, by: this.me };
      return v.by === this.me ? (local.find((l) => l.id === v.id) ?? v) : v;
    });
    if (mine && !this.riding) {
      const spot = this.world.nearest(actor.x, actor.y, 'foot');
      if (spot) actor.teleport(spot.x, spot.y, 'foot');
    }
  }
}
