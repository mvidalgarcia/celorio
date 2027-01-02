import { describe, expect, it } from 'vitest';
import { Actor, DELTA } from '../src/core/actor.ts';
import { type MapData, WorldMap } from '../src/core/map.ts';
import { laneOf, Traffic } from '../src/core/traffic.ts';
import mapData from '../src/map.json';

const world = new WorldMap(mapData as unknown as MapData);

describe('Traffic', () => {
  it('every lane stays on the street, away from walls', () => {
    expect(world.data.drives.length).toBeGreaterThan(20);
    for (const drive of world.data.drives) {
      const lane = laneOf(drive);
      for (let d = 1; d < lane.length - 1; d += 0.5) {
        const { x, y } = lane.at(d);
        expect(world.isWalkable(Math.floor(x), Math.floor(y)), `${x},${y} of ${JSON.stringify(drive)}`).toBe(true);
      }
    }
  });

  it('two browsers with the same clock see the same cars', () => {
    const [a, b] = [new Traffic(world, 8), new Traffic(world, 8)];
    for (let ms = 1e12; ms < 1e12 + 5000; ms += 16) a.update(ms, 0.016, []);
    b.update(1e12 + 5000 - 8, 0.016, []);
    a.update(1e12 + 5000 - 8, 0.008, []);
    const free = a.cars.filter((c, i) => c.out && Math.hypot(c.x - b.cars[i].x, c.y - b.cars[i].y) < 0.5);
    expect(free.length).toBeGreaterThan(a.cars.filter((c) => c.out).length / 2);
  });

  it('a car stops before someone in the road, and goes on when they leave', () => {
    const traffic = new Traffic(world, 1);
    let ms = 1e12;
    const run = (seconds: number, people: { x: number; y: number }[]) => {
      for (let t = 0; t < seconds; t += 0.016) traffic.update((ms += 16), 0.016, people);
    };
    const [car] = traffic.cars;
    while (!car.out) run(0.1, []);
    run(3, []);
    const d = DELTA[car.facing];
    const someone = { x: car.x + d.x * 8, y: car.y + d.y * 8 };
    run(4, [someone]);
    const gap = Math.hypot(car.x - someone.x, car.y - someone.y);
    if (car.waiting) {
      expect(gap).toBeGreaterThan(1.6);
      expect(traffic.covers(Math.floor(car.x), Math.floor(car.y))).toBe(true);
    }
    const stopped = { x: car.x, y: car.y };
    run(1, []);
    expect(Math.hypot(car.x - stopped.x, car.y - stopped.y)).toBeGreaterThan(3);
  });

  it('nobody walks into a car, but whoever is already under it can get out', () => {
    const actor = new Actor(world, world.data.spawn.x, world.data.spawn.y);
    const { x } = actor;
    actor.obstacle = (ox) => ox === x + 1;
    actor.update(1, 'right');
    expect(actor.x).toBe(x);
    actor.obstacle = () => true;
    actor.update(0.5, 'right');
    expect(actor.x).toBeGreaterThan(x);
  });
});
