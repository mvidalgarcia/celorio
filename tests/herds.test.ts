import { describe, expect, it } from 'vitest';
import { Herds } from '../src/core/herds.ts';
import { isLawn, WorldMap, type MapData } from '../src/core/map.ts';
import json from '../src/map.json';

const world = new WorldMap(json as unknown as MapData);

describe('Herds', () => {
  it('graze whole in their meadows, and never leave them', () => {
    const herds = new Herds(world);
    expect(herds.beasts).toHaveLength(world.data.herds.reduce((sum, h) => sum + h.count, 0));
    for (let now = 0; now < 600_000; now += 3_700) {
      herds.update(now);
      for (const { x, y } of herds.beasts) {
        expect(isLawn(world.terrain(Math.floor(x), Math.floor(y)))).toBe(true);
        expect(world.isWalkable(Math.floor(x), Math.floor(y))).toBe(true);
      }
    }
  });

  it('are in the same place for everyone, and block the way', () => {
    const [a, b] = [new Herds(world), new Herds(world)];
    a.update(1e12);
    b.update(5);
    b.update(1e12);
    expect(a.beasts).toEqual(b.beasts);
    const { x, y } = a.beasts[0];
    expect(a.covers(Math.floor(x), Math.floor(y))).toBe(true);
  });
});
