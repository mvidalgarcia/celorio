import type { Actor } from './actor.ts';
import type { VehicleKind, WorldMap } from './map.ts';

/** `by`: quién lo lleva; null si está aparcado en (x, y). */
export type Vehicle = { id: number; kind: VehicleKind; x: number; y: number; by: string | null };
export type Travel = 'foot' | VehicleKind;

/** Tiles a los que se llega para subir a algo aparcado o para saltar de la barca a tierra. */
const REACH: Record<VehicleKind, number> = { bike: 1, boat: 2 };

type Action = { label: string; run: () => void };

/** Bicis y barcas del mapa, y las reglas para que el jugador de este navegador las coja y las deje. */
export class Fleet {
  private vehicles: Vehicle[];
  /** Id de este jugador en la sala; jugando solo da igual cuál sea. */
  private me = 'me';
  /** Último sitio donde se ha dejado algo, pendiente de contárselo a la sala. */
  private dropped: { x: number; y: number } | null = null;
  private readonly world: WorldMap;

  constructor(world: WorldMap) {
    this.world = world;
    this.vehicles = world.vehicles();
  }

  get parked(): Vehicle[] {
    return this.vehicles.filter((v) => !v.by);
  }

  get riding(): Vehicle | null {
    return this.vehicles.find((v) => v.by === this.me) ?? null;
  }

  takeDrop(): { x: number; y: number } | undefined {
    const drop = this.dropped ?? undefined;
    this.dropped = null;
    return drop;
  }

  /** Lo que puede hacer el personaje donde está, o null. */
  action(actor: Actor): Action | null {
    if (actor.travel === 'bike') return { label: 'Dejar la bici', run: () => this.leave(actor, actor.x, actor.y) };
    if (actor.travel === 'boat') {
      const shore = this.world.nearest(actor.x, actor.y, 'foot', REACH.boat);
      return shore && { label: 'Bajar a tierra', run: () => this.leave(actor, shore.x, shore.y) };
    }
    const near = this.parked
      .map((v) => ({ v, away: Math.max(Math.abs(v.x - actor.x), Math.abs(v.y - actor.y)) }))
      .filter(({ v, away }) => away <= REACH[v.kind])
      .sort((a, b) => a.away - b.away)[0]?.v;
    if (!near) return null;
    return {
      label: near.kind === 'bike' ? 'Coger la bici' : 'Subir a la barca',
      run: () => {
        near.by = this.me;
        actor.hop(near.x, near.y, near.kind);
      },
    };
  }

  /** Deja aparcado lo que lleve y pasa a pie al tile indicado. */
  private leave(actor: Actor, x: number, y: number) {
    this.drop(actor);
    actor.hop(x, y, 'foot');
  }

  private drop(actor: Actor) {
    const { riding } = this;
    if (!riding) return;
    // Atravesando paredes se puede acabar en un sitio donde nadie podría recogerlo.
    Object.assign(riding, { by: null }, this.world.nearest(actor.x, actor.y, riding.kind));
    this.dropped = { x: riding.x, y: riding.y };
  }

  /** Aparece en el sitio válido más cercano, a pie o ya subido. Para el panel de debug. */
  place(actor: Actor, x: number, y: number, travel: Travel): void {
    if (travel !== actor.travel) {
      this.drop(actor);
      if (travel !== 'foot') {
        const free = this.parked.find((v) => v.kind === travel);
        if (free) free.by = this.me;
        else travel = 'foot'; // las llevan todas los demás
      }
    }
    const spot = this.world.nearest(x, y, travel);
    if (spot) actor.teleport(spot.x, spot.y, travel);
  }

  /** Lo aparcado vuelve a su sitio; el personaje queda a pie. */
  reset(actor: Actor): void {
    this.place(actor, actor.x, actor.y, 'foot');
    const home = this.world.vehicles();
    this.vehicles = this.vehicles.map((v) => (v.by ? v : home.find((h) => h.id === v.id)!));
  }

  /** Al entrar en una sala: lo que lleve pasa a su nombre nuevo. */
  enter(me: string): void {
    const { riding } = this;
    this.me = me;
    if (riding) riding.by = me;
  }

  /** Al salir de la sala: vuelve a jugar solo, con todo como al empezar. */
  exit(actor: Actor): void {
    this.place(actor, actor.x, actor.y, 'foot');
    this.dropped = null;
    this.vehicles = this.world.vehicles();
  }

  /**
   * Lista que manda la sala. Puede ir un poco por detrás de lo que se acaba de coger o dejar aquí,
   * así que lo propio se respeta salvo que otro se haya adelantado.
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
