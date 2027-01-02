import { describe, expect, it } from 'vitest';
import { Actor } from '../src/core/actor.ts';
import { Fleet } from '../src/core/fleet.ts';
import { WorldMap, type MapData } from '../src/core/map.ts';
import { isRising, nextTurn, tideLevel } from '../src/core/tide.ts';
import json from '../src/map.json';

const data = json as unknown as MapData;
/** Minutes between high or low water and the official tables. */
const off = (iso: string, rising: boolean) => {
  const at = Date.parse(iso);
  const from = at - 3 * 3_600_000;
  expect(isRising(from)).toBe(rising);
  return Math.abs(nextTurn(from) - at) / 60_000;
};

describe('The tide', () => {
  it('turns when the tables for Llanes say', () => {
    // Instituto Hidrográfico de la Marina, 2026
    for (const [at, rising] of [
      ['2026-09-01T11:42:00Z', false], ['2026-10-01T05:53:00Z', true], ['2026-10-01T12:07:00Z', false],
      ['2026-12-01T08:52:00Z', true], ['2026-12-01T15:12:00Z', false], ['2026-12-02T10:03:00Z', true],
    ] as const) expect(off(at, rising), at).toBeLessThan(12);
  });

  it('reaches further with a spring tide than with a neap one', () => {
    const range = (iso: string) => {
      const levels = Array.from({ length: 50 }, (_, i) => tideLevel(Date.parse(iso) + i * 900_000));
      return Math.max(...levels) - Math.min(...levels);
    };
    expect(range('2026-12-26T00:00:00Z')).toBeGreaterThan(range('2027-01-02T00:00:00Z') * 1.4);
  });
});

describe('The sea on the beach', () => {
  const count = (world: WorldMap, t: string) => {
    let n = 0;
    for (let y = 0; y < data.outdoors; y++) for (let x = 0; x < data.width; x++) if (world.terrain(x, y) === t) n++;
    return n;
  };

  it('covers the wet sand little by little, and uncovers it all again', () => {
    const world = new WorldMap(data);
    const [sand, sea, dry] = [count(world, ','), count(world, '~'), count(world, '.')];
    let before = sea;
    for (const level of [0.25, 0.5, 0.75, 1]) {
      const changed = world.rise(level);
      const now = count(world, '~');
      expect(now - before).toBe(changed.length);
      expect(changed.length).toBeGreaterThan(sand / 12);
      before = now;
    }
    expect(before).toBeGreaterThan(sea + sand * 0.95);
    expect(count(world, '.')).toBe(dry);
    world.rise(0);
    expect(count(world, ',')).toBe(sand);
  });

  it('leaves no pools behind', () => {
    const world = new WorldMap(data);
    world.rise(0.5);
    const alone = [];
    for (let y = 1; y < data.outdoors - 1; y++)
      for (let x = 1; x < data.width - 1; x++)
        if (world.terrain(x, y) === '~' && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => world.terrain(x + dx, y + dy) !== '~')) alone.push([x, y]);
    expect(alone).toEqual([]);
  });

  it('carries the boats to the edge and pushes the boards up', () => {
    const world = new WorldMap(data);
    const fleet = new Fleet(world);
    for (const level of [0, 0.3, 0.6, 0.9, 1, 0.4]) {
      world.rise(level);
      for (const v of fleet.parked) expect(world.allows(v.x, v.y, v.kind === 'surf' ? 'foot' : v.kind), `${v.kind} ${v.x},${v.y} at ${level}`).toBe(true);
      for (const v of fleet.parked.filter((v) => v.kind === 'boat' && v.y > 100)) expect(world.nearest(v.x, v.y, 'foot', 3), `boat ${v.x},${v.y} at ${level}`).not.toBeNull();
    }
  });

  it('sets afloat whoever stays there, and a boat can be taken where it is', () => {
    const world = new WorldMap(data);
    const fleet = new Fleet(world);
    const actor = new Actor(world, 100, 215);
    expect(actor.swimming).toBe(false);
    world.rise(1);
    expect(actor.swimming).toBe(true);
    const boat = fleet.parked.find((v) => v.kind === 'boat' && v.y > 100)!;
    actor.teleport(boat.x, boat.y, 'foot');
    fleet.action(actor)!.run();
    expect([actor.travel, actor.x, actor.y]).toEqual(['boat', boat.x, boat.y]);
    expect(fleet.riding!.id).toBe(boat.id);
  });
});
