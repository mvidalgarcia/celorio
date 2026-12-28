import { describe, expect, it } from 'vitest';
import { doorOf, insideIsland, isStreet, WorldMap, type MapData } from '../src/core/map.ts';
import json from '../src/map.json';

const data = json as unknown as MapData;
const world = new WorldMap(data);

/** Tile of a real-world point. */
function at(lat: number, lon: number) {
  const perLon = 111_320 * Math.cos((lat * Math.PI) / 180);
  return {
    x: Math.floor(((lon - data.origin.lon) * perLon) / data.metersPerTile),
    y: Math.floor(((data.origin.lat - lat) * 111_132) / data.metersPerTile),
  };
}

function reachable(): Set<number> {
  const seen = new Set([data.spawn.y * data.width + data.spawn.x]);
  for (const cell of seen) {
    const [x, y] = [cell % data.width, Math.floor(cell / data.width)];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
      if (world.isWalkable(x + dx, y + dy)) seen.add((y + dy) * data.width + x + dx);
  }
  return seen;
}

describe('Celorio map', () => {
  it('has the complete grid', () => {
    expect(data.terrain).toHaveLength(data.height);
    expect(new Set(data.terrain.map((r) => r.length))).toEqual(new Set([data.width]));
  });

  it('can be walked almost entirely from the starting point', () => {
    expect(world.isWalkable(data.spawn.x, data.spawn.y)).toBe(true);
    let total = 0;
    for (let y = 0; y < data.height; y++)
      for (let x = 0; x < data.width; x++) if (world.isWalkable(x, y)) total++;
    expect(reachable().size / total).toBeGreaterThan(0.9);
  });

  it('no building covers a street', () => {
    for (const b of data.buildings)
      b.rows.forEach((row, dy) =>
        [...row].forEach((c, dx) => {
          if (c === '#') expect(isStreet(world.terrain(b.x + dx, b.y + dy))).toBe(false);
        }),
      );
  });

  it('puts things close to their real location', () => {
    // Streets are straightened, so an offset of up to 18 m is allowed.
    const near = (lat: number, lon: number, ok: (x: number, y: number) => boolean) => {
      const c = at(lat, lon);
      for (let dy = -12; dy <= 12; dy++) for (let dx = -12; dx <= 12; dx++) if (ok(c.x + dx, c.y + dy)) return true;
      return false;
    };
    const kind = (k: string) => (x: number, y: number) => data.buildings[world.buildingIndex(x, y)]?.kind === k;
    expect(near(43.43096, -4.80634, kind('convent'))).toBe(true);
    expect(near(43.4331, -4.807, (x, y) => world.terrain(x, y) === '~')).toBe(true); // open sea
    expect(near(43.4315, -4.8082, (x, y) => world.terrain(x, y) === '.')).toBe(true); // Palombina
  });

  it('the island is wide at one end and pointed at the other', () => {
    const [i] = data.islands;
    const widthAt = (d: number) => {
      let n = 0;
      for (let s = -4; s <= 4; s += 0.05)
        if (insideIsland(i, i.x + i.toward.x * d + i.toward.y * s, i.y + i.toward.y * d + i.toward.x * s)) n += 0.05;
      return n;
    };
    expect(widthAt(0)).toBeCloseTo(2 * i.radius, 0);
    const widths = [1, 2, 3, 4, 5].map(widthAt);
    widths.forEach((v, k) => k && expect(v).toBeLessThan(widths[k - 1]));
    expect(widths[4]).toBeLessThan(0.6);
  });

  it('you can walk down to the beach, on dry and wet sand, but not onto the sea or the rocks', () => {
    const cells = [...reachable()].map((c) => world.terrain(c % data.width, Math.floor(c / data.width)));
    expect(cells.filter((t) => t === '.').length).toBeGreaterThan(2000);
    expect(cells.filter((t) => t === ',').length).toBeGreaterThan(2000);
    expect(cells.some((t) => t === '~' || t === 'R')).toBe(false);
  });

  it('the doors of several houses around the roundabout can be reached on foot', () => {
    const [i] = data.islands;
    const cells = reachable();
    const open = data.buildings
      .map(doorOf)
      .filter((d) => Math.hypot(d.x - i.x, d.y - i.y) < 42 && cells.has((d.y + 1) * data.width + d.x));
    expect(open.length).toBeGreaterThanOrEqual(8);
  });

  it('there are bikes within walking distance and boats on the shore of a single sea', () => {
    const land = reachable();
    const boats = data.vehicles.filter((v) => v.kind === 'boat');
    const sea = new Set([boats[0].y * data.width + boats[0].x]);
    for (const cell of sea) {
      const [x, y] = [cell % data.width, Math.floor(cell / data.width)];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
        if (world.allows(x + dx, y + dy, 'boat')) sea.add((y + dy) * data.width + x + dx);
    }
    expect(boats.length).toBe(3);
    for (const v of data.vehicles) expect((v.kind === 'boat' ? sea : land).has(v.y * data.width + v.x)).toBe(true);
    for (const p of data.places) expect(land.has(p.y * data.width + p.x)).toBe(true);
  });
});
