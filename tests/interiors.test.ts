import { describe, expect, it } from 'vitest';
import { Actor } from '../src/core/actor.ts';
import { Fleet } from '../src/core/fleet.ts';
import { WorldMap, type MapData } from '../src/core/map.ts';
import json from '../src/map.json';

const world = new WorldMap(json as unknown as MapData);
const church = world.data.interiors.find((r) => r.kind === 'church')!;

describe('The inside of the church', () => {
  it('can be walked from the door to the steps of the altar, and nowhere else', () => {
    const cells = [church.inside];
    const seen = new Set([`${church.inside.x},${church.inside.y}`]);
    for (const c of cells)
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [x, y] = [c.x + dx, c.y + dy];
        if (seen.has(`${x},${y}`) || !world.isWalkable(x, y)) continue;
        seen.add(`${x},${y}`);
        cells.push({ x, y });
      }
    expect(cells.every((c) => world.interiorAt(c.x, c.y) === church)).toBe(true);
    expect(seen.has(`${church.inside.x},${church.y + 9}`)).toBe(true);
  });

  it('is entered with the button at its door, and left with the one inside', () => {
    const fleet = new Fleet(world);
    const actor = new Actor(world, church.outside.x, church.outside.y);
    expect(world.isWalkable(actor.x, actor.y)).toBe(true);
    fleet.action(actor)!.run();
    expect(world.interiorAt(actor.x, actor.y)).toBe(church);
    actor.teleport(church.inside.x, church.inside.y);
    fleet.action(actor)!.run();
    expect(world.interiorAt(actor.x, actor.y)).toBeUndefined();
  });
});
