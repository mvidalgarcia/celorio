import { beforeEach, describe, expect, it } from 'vitest';
import { Actor, type Direction } from '../src/core/actor.ts';
import { Fleet } from '../src/core/fleet.ts';
import { WorldMap } from '../src/core/map.ts';

const world = new WorldMap({
  width: 12, height: 4, metersPerTile: 1, origin: { lat: 0, lon: 0 }, spawn: { x: 0, y: 3 },
  terrain: ['~~~~~~~~~~~~', '~~~~~~~~~~~~', '............', 'AAAAAAAAAAAA'],
  buildings: [], islands: [], gardens: { ways: [], bushes: [], trees: [] }, outdoors: 1e4, interiors: [], courts: [], crossings: [], drives: [], strolls: [], sunbathers: [], bathers: [], gulls: [], herds: [], places: [],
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

describe('bike and boat', () => {
  it('boards the boat somebody else rows, goes with them and takes over', () => {
    const rower = new Actor(world, 5, 1);
    rower.travel = 'boat';
    fleet.mates = () => [{ id: 'ana', actor: rower, ride: 1 }];
    const taken = (by: string) => world.vehicles().map((v) => (v.kind === 'boat' ? { ...v, by } : v));
    fleet.sync(taken('ana'), actor);
    actor.teleport(5, 2);
    act();
    expect([actor.travel, fleet.aboard?.id]).toEqual(['boat', 1]);
    rower.teleport(8, 0);
    fleet.board(actor);
    expect([actor.x, actor.y, actor.seat]).toEqual([8, 0, 1]);
    fleet.mates = () => [];
    fleet.sync(taken('me'), actor);
    fleet.board(actor);
    expect([fleet.riding?.id, fleet.aboard, actor.seat]).toEqual([1, null, 0]);
  });

  it('takes the bike, goes faster and leaves it where it is', () => {
    act();
    expect([actor.travel, actor.x, fleet.parked.length]).toEqual(['bike', 1, 1]);
    go('right', 0.5);
    go(null, 1);
    expect(actor.x).toBeGreaterThan(5);
    const x = actor.x;
    act();
    expect(actor.travel).toBe('foot');
    expect(fleet.parked).toContainEqual({ id: 0, kind: 'bike', x, y: 3, by: null });
  });

  it('a bike cannot enter the sea', () => {
    act();
    go('up', 2);
    expect([actor.x, actor.y]).toEqual([1, 2]);
  });

  it('a bike is always faster than walking, also on sand and at any speed setting', () => {
    const run = (travel: 'foot' | 'bike', y: number, boost: number) => {
      const a = new Actor(world, 0, y);
      [a.travel, a.boost, a.facing] = [travel, boost, 'right'];
      for (let i = 0; i < 12; i++) a.update(1 / 60, 'right');
      return a.position.x;
    };
    for (const boost of [1, 2, 4]) {
      for (const y of [2, 3]) expect(run('bike', y, boost)).toBeGreaterThan(run('foot', y, boost) * 1.4);
      expect(run('bike', 2, boost)).toBeLessThan(run('bike', 3, boost));
    }
  });

  it('boards the boat, sails, does not run onto land and gets off on the sand', () => {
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
    expect(fleet.parked).toContainEqual({ id: 1, kind: 'boat', x: 11, y: 1, by: null });
  });

  it('far from everything there is nothing to do', () => {
    actor.teleport(9, 3);
    expect(fleet.action(actor)).toBeNull();
  });

  it('the debug panel gets on and off without duplicating vehicles, and everything goes back to its place', () => {
    for (const travel of ['boat', 'bike', 'foot', 'boat', 'foot'] as const) {
      fleet.place(actor, actor.x, actor.y, travel);
      expect(world.allows(actor.x, actor.y, travel)).toBe(true);
      expect(fleet.parked.length).toBe(travel === 'foot' ? 2 : 1);
    }
    fleet.place(actor, 0, 0, 'boat');
    fleet.reset(actor);
    expect(actor.travel).toBe('foot');
    expect(fleet.parked).toEqual(world.vehicles());
  });
});
