import { describe, expect, it } from 'vitest';
import { type MapData, WorldMap } from '../src/core/map.ts';
import { Neighbours, phrases } from '../src/core/neighbours.ts';
import mapData from '../src/map.json';

const world = new WorldMap(mapData as unknown as MapData);
const T0 = 1.7e12;
const nobody = () => false;
const hush = () => {};

describe('Neighbours', () => {
  it('their walks go only where one can walk', () => {
    expect(world.data.strolls.length).toBeGreaterThan(10);
    for (const stroll of world.data.strolls)
      for (let i = 1; i < stroll.length; i++) {
        let [x, y] = stroll[i - 1];
        const [tx, ty] = stroll[i];
        expect(x === tx || y === ty).toBe(true);
        for (; x !== tx || y !== ty; x += Math.sign(tx - x), y += Math.sign(ty - y)) expect(world.isWalkable(x, y), `${x},${y}`).toBe(true);
      }
  });

  it('two browsers with the same clock see them at the same place', () => {
    const [a, b] = [new Neighbours(world, 20), new Neighbours(world, 20)];
    for (let t = 0; t <= 3000; t += 20) a.update(T0 + t, 0.02, [], nobody, hush);
    b.update(T0 + 3000, 0.02, [], nobody, hush);
    a.people.forEach((p, i) => expect(Math.hypot(p.x - b.people[i].x, p.y - b.people[i].y)).toBeLessThan(1e-6));
  });

  it('one stops and says hello to whoever gets in front, and then goes on', () => {
    const all = new Neighbours(world, 20);
    const said: string[] = [];
    let ms = T0;
    const run = (seconds: number, players: { x: number; y: number }[]) => {
      for (let t = 0; t < seconds; t += 0.02) all.update((ms += 20), 0.02, players, nobody, (_, text) => said.push(text));
    };
    run(0.1, []);
    const p = all.people.find((o) => o.moving)!;
    const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[p.facing];
    run(2, [{ x: p.x + d[0], y: p.y + d[1] }]);
    expect(p.moving).toBe(false);
    expect(said.length).toBeGreaterThan(0);
    run(1, []);
    expect(p.moving).toBe(true);
  });
});

describe('What the neighbours say', () => {
  it('depends on the place, the hour and the dog, and fits in a bubble', () => {
    expect(phrases(['church'], 10, false).some((t) => t.includes('bóveda'))).toBe(true);
    expect(phrases([], 10, false).some((t) => t.includes('bóveda') || t.includes('perr'))).toBe(false);
    expect(phrases([], 10, false)).toContain('¡Buenos días!');
    expect(phrases([], 10, false, true).some((t) => t.includes('orbayu'))).toBe(true);
    expect(phrases([], 10, false, true)).not.toContain('¡Qué buen día hace!');
    expect(phrases([], 23, true)).not.toContain('¡Buenos días!');
    for (const t of phrases(['beach', 'church', 'port', 'bar', 'tower'], 15, true)) expect(t.length, t).toBeLessThan(60);
  });
});
