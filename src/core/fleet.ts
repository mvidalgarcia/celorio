import type { Actor } from './actor.ts';
import type { VehicleKind, WorldMap } from './map.ts';

export type Vehicle = { kind: VehicleKind; x: number; y: number };
export type Travel = 'foot' | VehicleKind;

/** Tiles a los que se llega para subir a algo aparcado o para saltar de la barca a tierra. */
const REACH: Record<VehicleKind, number> = { bike: 1, boat: 2 };

type Action = { label: string; run: () => void };

/** Bicis y barcas aparcadas por el mapa, y las reglas para cogerlas y dejarlas. */
export class Fleet {
  readonly parked: Vehicle[];
  private readonly world: WorldMap;

  constructor(world: WorldMap) {
    this.world = world;
    this.parked = world.data.vehicles.map((v) => ({ ...v }));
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
        this.parked.splice(this.parked.indexOf(near), 1);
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
    if (actor.travel === 'foot') return;
    // Atravesando paredes se puede acabar en un sitio donde nadie podría recogerlo.
    const spot = this.world.nearest(actor.x, actor.y, actor.travel);
    if (spot) this.parked.push({ kind: actor.travel, ...spot });
  }

  /** Aparece en el sitio válido más cercano, a pie o ya subido. Para el panel de debug. */
  place(actor: Actor, x: number, y: number, travel: Travel): void {
    const spot = this.world.nearest(x, y, travel);
    if (!spot) return;
    if (travel !== actor.travel) {
      this.drop(actor);
      // Se reutiliza uno aparcado, para que no se vayan acumulando.
      const i = this.parked.findIndex((v) => v.kind === travel);
      if (i >= 0) this.parked.splice(i, 1);
    }
    actor.teleport(spot.x, spot.y, travel);
  }

  /** Todo como al empezar; el personaje queda a pie. */
  reset(actor: Actor): void {
    this.place(actor, actor.x, actor.y, 'foot');
    this.parked.splice(0, Infinity, ...this.world.data.vehicles.map((v) => ({ ...v })));
  }
}
