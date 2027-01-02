import { describe, expect, it } from 'vitest';
import { Actor } from '../src/core/actor.ts';
import { isFloor, PLANS, TALKERS } from '../src/core/interiors.ts';
import { Fleet } from '../src/core/fleet.ts';
import { WorldMap, type MapData } from '../src/core/map.ts';
import json from '../src/map.json';

const world = new WorldMap(json as unknown as MapData);
/** A tile that has to be within reach from the door. */
const GOALS = { church: [8, 9], chiki: [17, 3], market: [1, 3] };

describe.each(world.data.interiors)('The inside of: $name', (room) => {
  it('can be walked from the door to the far end, and nowhere else', () => {
    const cells = [room.inside];
    const seen = new Set([`${room.inside.x},${room.inside.y}`]);
    for (const c of cells)
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [x, y] = [c.x + dx, c.y + dy];
        if (seen.has(`${x},${y}`) || !world.isWalkable(x, y)) continue;
        seen.add(`${x},${y}`);
        cells.push({ x, y });
      }
    expect(cells.every((c) => world.interiorAt(c.x, c.y) === room)).toBe(true);
    expect(seen.has(`${room.x + GOALS[room.kind][0]},${room.y + GOALS[room.kind][1]}`)).toBe(true);
  });

  it('is entered with the button at its door, and left with the one inside', () => {
    const fleet = new Fleet(world);
    const actor = new Actor(world, room.outside.x, room.outside.y);
    expect(world.isWalkable(actor.x, actor.y)).toBe(true);
    fleet.action(actor)!.run();
    expect(world.interiorAt(actor.x, actor.y)).toBe(room);
    actor.teleport(room.inside.x, room.inside.y);
    fleet.action(actor)!.run();
    expect(world.interiorAt(actor.x, actor.y)).toBeUndefined();
  });

  it('has people to talk to, who are not in the way', () => {
    for (const { x, y } of TALKERS[room.kind]) expect(isFloor(PLANS[room.kind][y][x])).toBe(false);
  });
});
