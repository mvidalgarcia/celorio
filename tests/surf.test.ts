import { beforeEach, describe, expect, it } from 'vitest';
import { Actor, type Direction, WAVE_SPEED } from '../src/core/actor.ts';
import { Fleet } from '../src/core/fleet.ts';
import { WorldMap } from '../src/core/map.ts';
import { type Crest, Swell } from '../src/core/swell.ts';

const SEA = 60;
const world = new WorldMap({
  width: 80, height: SEA + 4, metersPerTile: 1, origin: { lat: 0, lon: 0 }, spawn: { x: 0, y: SEA },
  terrain: [...Array<string>(SEA).fill('~'.repeat(80)), ...Array<string>(4).fill('.'.repeat(80))],
  buildings: [], islands: [], gardens: { ways: [], bushes: [], trees: [] }, outdoors: 1e4, interiors: [], courts: [], crossings: [], drives: [], strolls: [], sunbathers: [], bathers: [], gulls: [], herds: [], places: [],
  vehicles: [{ kind: 'surf', x: 41, y: SEA }],
});
let actor: Actor;
let fleet: Fleet;
let swell: Swell;
let now: number;
const go = (want: Direction | null, seconds: number, until = () => false) => {
  for (let i = 0; i < seconds * 60 && !until(); i++) {
    now += 1000 / 60;
    swell.setTime(now);
    swell.carry(actor, want);
    actor.update(1 / 60, want);
  }
};
const all = () => swell.crests(0, 0, 79, SEA);
/** In the water, a couple of tiles ahead of the middle of a wave. */
const wait = (facing: Direction): Crest => {
  const crest = all().find((c) => c.y > 5 && c.y < 25 && c.x0 > 4 && c.x1 < 75)!;
  actor.teleport(Math.round((crest.x0 + crest.x1) / 2), Math.ceil(crest.y) + 2, 'surf');
  actor.facing = facing;
  return crest;
};

beforeEach(() => {
  actor = new Actor(world, 40, SEA);
  fleet = new Fleet(world);
  swell = new Swell();
  now = 1_800_000_000_000;
  swell.setTime(now);
});

describe('surfing', () => {
  it('the board is carried on land, paddled at sea and left only on land', () => {
    expect(fleet.action(actor)!.label).toBe('Coger la tabla');
    fleet.action(actor)!.run();
    go(null, 1);
    expect([actor.travel, actor.x, actor.afloat]).toEqual(['surf', 41, false]);
    go('up', 1);
    expect(actor.afloat).toBe(true);
    expect(fleet.action(actor)).toBeNull();
    go('down', 10, () => !actor.afloat);
    go(null, 1);
    const { x, y } = actor;
    fleet.action(actor)!.run();
    expect(actor.travel).toBe('foot');
    expect(fleet.parked).toEqual([{ id: 0, kind: 'surf', x, y, by: null }]);
  });

  it('a wave carries whoever faces the beach all the way to the shore', () => {
    wait('down');
    const start = actor.y;
    go(null, 2, () => actor.wave);
    expect(actor.wave).toBe(true);
    const caught = now;
    go(null, 30, () => !actor.wave);
    expect(actor.y).toBe(SEA - 1);
    expect((now - caught) / 1000).toBeCloseTo((SEA - 1 - start) / WAVE_SPEED, 0);
  });

  it('whoever is heading out to sea goes over the waves', () => {
    wait('up');
    const { y } = actor;
    go(null, 5);
    expect([actor.y, actor.wave]).toEqual([y, false]);
  });

  it('steering runs along the wave until its end, and up lets it go', () => {
    wait('down');
    go(null, 2, () => actor.wave);
    const { x, y } = actor;
    go('right', 0.7);
    expect(actor.wave).toBe(true);
    expect(actor.x - x).toBeGreaterThan(2);
    expect(actor.y - y).toBeGreaterThan(2);
    go('up', 0.5);
    expect(actor.wave).toBe(false);

    wait('down');
    go(null, 2, () => actor.wave);
    go('left', 10, () => !actor.wave);
    expect(actor.y).toBeLessThan(SEA - 1);
  });

  it('waves are the same for everyone, leave gaps and keep coming', () => {
    const other = new Swell();
    other.setTime(now);
    expect(other.crests(0, 0, 79, SEA)).toEqual(all());
    for (const c of all()) expect(c.x1 - c.x0).toBeGreaterThan(10);
    // Seen from any spot, a wave arrives soon enough
    for (const x of [5, 30, 55]) {
      let waves = 0;
      for (let s = 0; s < 60; s++) {
        swell.setTime(now + s * 1000);
        waves += swell.crests(x, 20, x, 20 + WAVE_SPEED - 0.001).length;
      }
      expect(waves).toBeGreaterThan(6);
    }
  });
});
