import { describe, expect, it } from 'vitest';
import { Actor, type Direction } from '../src/core/actor.ts';
import { WorldMap } from '../src/core/map.ts';

const world = new WorldMap({
  width: 5, height: 3, metersPerTile: 1, origin: { lat: 0, lon: 0 }, spawn: { x: 0, y: 0 },
  terrain: ['AAAA~', 'ATAAA', 'AAAAA'],
  buildings: [{ id: 1, kind: 'house', roof: 'tile', x: 2, y: 1, rows: ['##'] }],
  islands: [], gardens: { ways: [], bushes: [], trees: [] }, outdoors: 1e4, interiors: [], courts: [], crossings: [], drives: [], strolls: [], sunbathers: [], bathers: [], gulls: [], herds: [], vehicles: [], places: [],
});

function walk(actor: Actor, dir: Direction | null, seconds: number, fps = 60) {
  for (let i = 0; i < seconds * fps; i++) actor.update(1 / fps, dir);
}

describe('Actor', () => {
  it('walks and stops before the sea', () => {
    const a = new Actor(world, 0, 0);
    walk(a, 'right', 3);
    expect([a.x, a.y, a.moving]).toEqual([3, 0, false]);
  });

  it('does not go through trees, buildings or the edge of the map', () => {
    const a = new Actor(world, 0, 1);
    walk(a, 'right', 1);
    expect([a.x, a.y]).toEqual([0, 1]);
    walk(a, 'left', 1);
    expect([a.x, a.y]).toEqual([0, 1]);
    const b = new Actor(world, 2, 0);
    walk(b, 'down', 1);
    expect([b.x, b.y, b.facing]).toEqual([2, 0, 'down']);
  });

  it('a quick tap turns without moving', () => {
    const a = new Actor(world, 0, 0);
    walk(a, 'right', 0.05);
    walk(a, null, 0.5);
    expect([a.x, a.facing]).toEqual([0, 'right']);
  });

  it('finishes the step when the key is released', () => {
    const a = new Actor(world, 0, 0);
    walk(a, 'down', 0.08);
    expect(a.moving).toBe(true);
    walk(a, null, 1);
    expect(a.moving).toBe(false);
    expect(a.position).toEqual({ x: 0, y: 1 });
  });

  it('moves at the same speed at any frame rate', () => {
    const run = (fps: number) => {
      const a = new Actor(world, 0, 2);
      walk(a, 'right', 0.5, fps);
      return a.position.x;
    };
    expect(run(20)).toBeCloseTo(run(120), 5);
  });

  it('teleports to the nearest street and keeps walking', () => {
    const a = new Actor(world, 0, 0);
    walk(a, 'right', 0.2); // halfway through a step
    const target = world.nearest(4, 0, 'foot')!; // sea
    expect(world.isWalkable(target.x, target.y)).toBe(true);
    a.teleport(target.x, target.y);
    expect([a.moving, a.position]).toEqual([false, target]);
    a.teleport(4, 2);
    walk(a, 'up', 1);
    expect([a.x, a.y]).toEqual([4, 1]);
  });
});
