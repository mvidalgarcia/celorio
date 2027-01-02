import { describe, expect, it } from 'vitest';
import { Actor } from '../src/core/actor.ts';
import { Fleet } from '../src/core/fleet.ts';
import { WorldMap } from '../src/core/map.ts';

/** Sea, a strip of sand on the left, a promenade on the right. */
const world = new WorldMap({
  width: 6, height: 8, metersPerTile: 1, origin: { lat: 0, lon: 0 }, spawn: { x: 0, y: 6 },
  terrain: [...Array<string>(5).fill('~~~~~~'), '...QQQ', '...QQQ', '...QQQ'],
  buildings: [], islands: [], gardens: { ways: [], bushes: [], trees: [] }, outdoors: 1e4, interiors: [], courts: [], crossings: [], drives: [], strolls: [], sunbathers: [], bathers: [], gulls: [], herds: [], places: [],
  vehicles: [{ kind: 'boat', x: 5, y: 0 }],
});

describe('Swimming', () => {
  it('one walks into the sea from the sand, swims slowly and comes out again', () => {
    const actor = new Actor(world, 1, 5);
    actor.update(1, 'up');
    expect(actor.swimming).toBe(true);
    expect(actor.y).toBeGreaterThan(0);
    actor.update(3, 'down');
    expect(actor.swimming).toBe(false);
    expect(actor.y).toBeGreaterThan(5);
  });

  it('from a promenade one neither jumps in nor climbs out', () => {
    const actor = new Actor(world, 4, 5);
    actor.update(2, 'up');
    expect(actor.y).toBe(5);
    actor.teleport(4, 3, 'foot');
    actor.update(3, 'down');
    expect(actor.y).toBe(4);
  });

  it('a swimmer climbs into a boat, and jumps off it far from land', () => {
    const fleet = new Fleet(world);
    const actor = new Actor(world, 4, 1);
    fleet.action(actor)!.run();
    expect(actor.travel).toBe('boat');
    actor.update(1, null);
    const jump = fleet.action(actor)!;
    expect(jump.label).toBe('Tirarse al agua');
    jump.run();
    expect(actor.swimming).toBe(true);
    expect(fleet.parked).toHaveLength(1);
  });

  it('with a bike nobody gets wet', () => {
    const actor = new Actor(world, 1, 5);
    actor.travel = 'bike';
    actor.update(1, 'up');
    expect(actor.y).toBe(5);
  });
});
