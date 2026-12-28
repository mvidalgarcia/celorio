import { beforeEach, describe, expect, it } from 'vitest';
import { Actor, type Direction } from '../src/core/actor.ts';
import { Fleet } from '../src/core/fleet.ts';
import { WorldMap } from '../src/core/map.ts';

const world = new WorldMap({
  width: 12, height: 4, metersPerTile: 1, origin: { lat: 0, lon: 0 }, spawn: { x: 0, y: 3 },
  terrain: ['~~~~~~~~~~~~', '~~~~~~~~~~~~', '............', 'AAAAAAAAAAAA'],
  buildings: [], islands: [], places: [],
  vehicles: [{ kind: 'bike', x: 1, y: 3 }, { kind: 'boat', x: 5, y: 1 }],
});
let actor: Actor;
let fleet: Fleet;
const go = (dir: Direction | null, seconds: number) => {
  for (let i = 0; i < seconds * 60; i++) actor.update(1 / 60, dir);
};
const act = () => {
  fleet.action(actor)!.run();
  go(null, 1);
};
beforeEach(() => {
  actor = new Actor(world, 0, 3);
  fleet = new Fleet(world);
});

describe('bici y barca', () => {
  it('coge la bici, corre más y la deja donde está', () => {
    act();
    expect([actor.travel, actor.x, fleet.parked.length]).toEqual(['bike', 1, 1]);
    go('right', 0.5);
    go(null, 1);
    expect(actor.x).toBeGreaterThan(5);
    const x = actor.x;
    act();
    expect(actor.travel).toBe('foot');
    expect(fleet.parked).toContainEqual({ kind: 'bike', x, y: 3 });
  });

  it('en bici no se entra en el mar y por la arena se va más despacio', () => {
    act();
    go('up', 2);
    expect([actor.x, actor.y]).toEqual([1, 2]);
    go('right', 0.5);
    expect(actor.position.x).toBeLessThan(4);
  });

  it('sube a la barca, navega, no pisa tierra y desembarca en la arena', () => {
    actor.teleport(5, 2);
    expect(fleet.action(actor)!.label).toBe('Subir a la barca');
    act();
    expect([actor.travel, actor.x, actor.y]).toEqual(['boat', 5, 1]);
    go('down', 1);
    expect(actor.y).toBe(1);
    go('right', 3);
    expect(actor.x).toBe(11);
    act();
    expect([actor.travel, actor.x, actor.y]).toEqual(['foot', 11, 2]);
    expect(fleet.parked).toContainEqual({ kind: 'boat', x: 11, y: 1 });
  });

  it('lejos de todo no hay nada que hacer', () => {
    actor.teleport(9, 3);
    expect(fleet.action(actor)).toBeNull();
  });

  it('el panel de debug sube y baja sin duplicar vehículos, y todo vuelve a su sitio', () => {
    for (const travel of ['boat', 'bike', 'foot', 'boat', 'foot'] as const) {
      fleet.place(actor, actor.x, actor.y, travel);
      expect(world.allows(actor.x, actor.y, travel)).toBe(true);
      expect(fleet.parked.length).toBe(travel === 'foot' ? 2 : 1);
    }
    fleet.place(actor, 0, 0, 'boat');
    fleet.reset(actor);
    expect(actor.travel).toBe('foot');
    expect(fleet.parked).toEqual(world.data.vehicles);
  });
});
