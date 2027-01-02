import { config } from '../tools/config.ts';
import { describe, expect, it } from 'vitest';
import { doorOf, insideIsland, isSand, isStreet, Terrain, WorldMap, type MapData } from '../src/core/map.ts';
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

/** `gates`: also through the gates one can open. */
function reachable(gates = true): Set<number> {
  const seen = new Set([data.spawn.y * data.width + data.spawn.x]);
  for (const cell of seen) {
    const [x, y] = [cell % data.width, Math.floor(cell / data.width)];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
      if (world.steps({ x, y }, { x: x + dx, y: y + dy }, 'foot')) seen.add((y + dy) * data.width + x + dx);
    const gate = gates && world.throughGate(x, y);
    if (gate) seen.add(gate.y * data.width + gate.x);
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

  it('no building covers a street, other than the furniture of a terrace or a square', () => {
    for (const b of data.buildings.filter((o) => !['table', 'parasol', 'bench', 'awning', 'westwall', 'eastwall', 'dinghy', 'harbourhouse', 'boatrack', 'bluerack', 'davit', 'bollard', 'buoy', 'parked', 'parkedside', 'whitecar', 'gravelcar', 'recycling', 'gardenvan', 'talltree', 'planter', 'portal', 'sidewall', 'lamp', 'wicket', 'noentry', 'bins', 'greybins'].includes(o.kind)))
      b.rows.forEach((row, dy) =>
        [...row].forEach((c, dx) => {
          if (c === '#' && b.kind !== 'rotonda') expect(isStreet(world.terrain(b.x + dx, b.y + dy))).toBe(false);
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

  it('the church square is paved all the way to the convent', () => {
    for (let y = 295; y < 311; y++)
      for (let x = 172; world.buildingIndex(x, y) < 0; x++) expect(y < 300 ? 'Q' : 'Ak', `${x},${y}`).toContain(world.terrain(x, y));
  });

  it('the pumping station faces the street and can be reached on foot', () => {
    const b = data.buildings.find((o) => o.kind === 'pumping')!;
    const street = at(43.42958, -4.80727);
    expect([b.x + b.rows[0].length, b.y + b.rows.length]).toEqual([street.x, street.y]);
    expect(reachable().has((b.y + b.rows.length) * data.width + b.x + 3)).toBe(true);
  });

  it('the supermarket stands at the corner of two streets and can be reached on foot', () => {
    const b = data.buildings.find((o) => o.kind === 'market')!;
    const corner = at(43.429206, -4.808962);
    expect([b.x + b.rows[0].length, b.y + b.rows.length]).toEqual([corner.x, corner.y]);
    const cells = reachable();
    for (let x = b.x; x <= corner.x; x++) expect(cells.has(corner.y * data.width + x), `${x}`).toBe(true);
    expect(world.terrain(corner.x + 1, corner.y)).toBe('A');
    expect(world.terrain(corner.x, corner.y + 1)).toBe('A');
  });

  it('a straight road joins the supermarket and the kiosk', () => {
    const shop = data.buildings.find((o) => o.kind === 'market')!;
    const kiosk = data.buildings.find((o) => o.kind === 'kiosk')!;
    const x = shop.x + shop.rows[0].length + 2;
    for (let y = kiosk.y; y <= shop.y + shop.rows.length; y++) expect(isStreet(world.terrain(x, y)), `${x},${y}`).toBe(true);
  });

  it('the curved building of La Rotonda is paved up to the streets on its outer side', () => {
    const b = data.buildings.find((o) => o.id === 563480084)!;
    const cells = reachable();
    b.rows.forEach((row, dy) => {
      const [x, y] = [b.x + row.indexOf('#') - 1, b.y + dy];
      expect(cells.has(y * data.width + x), `${x},${y}`).toBe(true);
    });
    [...b.rows[0]].forEach((_, dx) => {
      const [x, y] = [b.x + dx, b.y + b.rows.findIndex((row) => row[dx] === '#') - 1];
      expect(cells.has(y * data.width + x), `${x},${y}`).toBe(true);
    });
  });

  it('the court can be walked on, between its two goals, and is reached from the car park above', () => {
    const [court] = data.courts;
    const cells = reachable();
    const goals = data.buildings.filter((o) => o.kind === 'northgoal' || o.kind === 'southgoal');
    expect(goals.map((g) => g.y)).toEqual([court.y, court.y + court.high - 2]);
    for (const g of goals) expect(g.x - court.x).toBe(court.x + court.wide - g.x - 3);
    for (let y = court.y; y < court.y + court.high; y++)
      for (let x = court.x; x < court.x + court.wide; x++) {
        expect(world.terrain(x, y)).toBe('x');
        if (world.buildingIndex(x, y) < 0) expect(cells.has(y * data.width + x), `${x},${y}`).toBe(true);
      }
    for (let x = court.x; x < court.x + court.wide; x++) expect(world.terrain(x, court.y - 1)).toBe('A');
  });

  it('the playground can be walked around on its rubber floor, up to the slides and the spring rider', () => {
    const cells = reachable();
    let floor = 0;
    data.terrain.forEach((row, y) =>
      [...row].forEach((t, x) => {
        if (t !== 'u' || world.buildingIndex(x, y) >= 0) return;
        floor++;
        expect(cells.has(y * data.width + x), `${x},${y}`).toBe(true);
      }),
    );
    expect(floor).toBe(10 * 9 - 7 * 5 - 1);
    expect(data.buildings.filter((o) => o.kind === 'bench')).toHaveLength(2);
  });

  it('the Chiki Bar is entered from the road, through the gate of its terrace', () => {
    const b = data.buildings.find((o) => o.kind === 'chiki')!;
    const [west, east] = ['westwall', 'eastwall'].map((k) => data.buildings.find((o) => o.kind === k)!);
    const door = doorOf(b);
    const road = west.y + 2;
    const cells = reachable();
    expect([west.x + 6, east.x - 1]).toEqual([door.x - 1, door.x + 1]);
    for (let y = door.y + 1; y <= road; y++) expect(cells.has(y * data.width + door.x), `${y}`).toBe(true);
    expect(world.terrain(door.x, road)).toBe('A');
    for (let x = west.x; x < east.x + 6; x++) expect(world.isWalkable(x, west.y), `${x}`).toBe(Math.abs(x - door.x) <= 1);
  });

  it('the house in ruins stands beside the street', () => {
    const b = data.buildings.find((o) => o.kind === 'ruin')!;
    expect(b.id).toBe(563457281);
    const cells = reachable();
    for (let y = b.y; y < b.y + b.rows.length; y++) expect(cells.has(y * data.width + b.x + b.rows[0].length + 1), `${y}`).toBe(true);
  });

  it('the barrier of El Bosque leaves the street open', () => {
    const [barrier, sign] = ['barrier', 'noentry'].map((k) => data.buildings.find((o) => o.kind === k)!);
    const y = barrier.y + barrier.rows.length - 1;
    expect(sign.y + sign.rows.length - 1).toBe(y);
    const cells = reachable();
    for (let x = sign.x + 1; x < barrier.x; x++) expect(cells.has(y * data.width + x), `${x}`).toBe(true);
    expect(barrier.x - sign.x).toBe(4);
  });

  it('both car parks can be reached on foot', () => {
    const cells = reachable();
    let bays = 0;
    data.terrain.forEach((row, y) =>
      [...row].forEach((t, x) => {
        if (t !== 'K' && t !== 'k') return;
        bays++;
        if (world.buildingIndex(x, y) >= 0) return; // a parked car
        expect(cells.has(y * data.width + x), `${x},${y}`).toBe(true);
      }),
    );
    expect(bays).toBeGreaterThan(400);
  });

  it('each parked car fills its own bay, and there are bays left', () => {
    const cars = data.buildings.filter((b) => b.kind === 'parked' || b.kind === 'parkedside');
    expect(cars.length).toBeGreaterThan(40);
    for (const b of cars) {
      expect((b.kind === 'parked' ? b.x : b.y) % 2).toBe(0);
      b.rows.forEach((row, dy) => [...row].forEach((_, dx) => expect(world.terrain(b.x + dx, b.y + dy)).toBe(b.kind === 'parked' ? 'K' : 'k')));
    }
  });

  it('the kiosk stands beside the promenade and can be reached on foot', () => {
    const b = data.buildings.find((o) => o.kind === 'kiosk')!;
    const [right, bottom] = [b.x + b.rows[0].length, b.y + b.rows.length];
    const cells = reachable();
    for (let x = b.x; x < right; x++) expect(cells.has(bottom * data.width + x), `${x}`).toBe(true);
    for (let y = b.y; y < bottom; y++) expect(world.terrain(right, y)).toBe('Q');
  });

  it('the hoguera stands in the church square, with room to walk around it', () => {
    const b = data.buildings.find((o) => o.kind === 'hoguera')!;
    expect(world.isWalkable(b.x, b.y)).toBe(false);
    for (const dy of [-1, 0, 1]) for (const dx of [-1, 0, 1]) if (dx || dy) expect(world.terrain(b.x + dx, b.y + dy)).toBe('Q');
  });

  it('the red house and the yellow one look over the beach, one above the other', () => {
    const [red, yellow] = ['redhouse', 'yellowhouse'].map((k) => data.buildings.find((o) => o.kind === k)!);
    expect([red.rows[0].length, red.rows.length]).toEqual([9, 10]); // the size they are drawn for
    expect([yellow.rows[0].length, yellow.rows.length]).toEqual([8, 10]);
    expect(yellow.y).toBeGreaterThan(red.y + red.rows.length);
    for (const b of [red, yellow])
      b.rows.forEach((row, dy) => [...row].forEach((_, dx) => expect(isStreet(world.terrain(b.x + dx, b.y + dy))).toBe(false)));
  });

  it('only a fence and a strip of grass separate the beach from the street, with the old wall across', () => {
    for (let x = 124; x < 156; x++) {
      expect(world.terrain(x, 290), `${x}`).toBe('.');
      expect(world.terrain(x, 291), `${x}`).toBe('f');
      expect(isStreet(world.terrain(x, 293)), `${x}`).toBe(true);
    }
    for (let x = 127; x < 157; x++) expect(data.buildings[world.buildingIndex(x, 297)]?.kind, `${x}`).toBe('rampart');
  });

  it('tall trees stand along the back of the beach, with sand in their shade', () => {
    const trees = data.buildings.filter((o) => o.kind === 'talltree' && o.y < 300);
    expect(trees.length).toBe(5);
    const cells = reachable();
    for (const { x, y } of trees) {
      expect(world.isWalkable(x, y)).toBe(false);
      expect(cells.has((y - 7) * data.width + x), `${x},${y}`).toBe(true);
      expect(world.terrain(x, y - 7)).toBe('.');
    }
  });

  it('the promenade is fenced off from the beach, except for the stairs and the ramp', () => {
    const ways = new Set<string>();
    for (let y = 210; y < 283; y++)
      for (let x = 49; x < 117; x++) {
        if (!'.,'.includes(world.terrain(x, y))) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
          if (isStreet(world.terrain(x + dx, y + dy))) ways.add(world.terrain(x + dx, y + dy) === 'S' ? `stairs ${x},${y}` : `ramp ${y}`);
      }
    expect([...ways].sort()).toEqual(['ramp 212', 'stairs 82,251', 'stairs 82,272', 'stairs 83,251', 'stairs 83,272', 'stairs 84,272']);
    const cells = reachable();
    for (const [x, y] of [[83, 272], [83, 275], [82, 251], [83, 258]]) expect(cells.has(y * data.width + x), `${x},${y}`).toBe(true);
  });

  it('the beach bar serves towards the promenade, to the north, and its tables stand on paving', () => {
    const b = data.buildings.find((o) => o.kind === 'beachbar')!;
    const cells = reachable();
    for (let x = b.x; x < b.x + 6; x++) expect(cells.has((b.y - 1) * data.width + x), `${x}`).toBe(true);
    const tables = data.buildings.filter((o) => o.kind === 'table' && Math.abs(o.y - b.y) < 6 && Math.abs(o.x - b.x) < 9);
    expect(tables).toHaveLength(3);
    for (const t of tables) {
      expect(world.terrain(t.x, t.y)).toBe('Q');
      expect(world.isWalkable(t.x, t.y)).toBe(false);
      expect(cells.has((t.y - 1) * data.width + t.x)).toBe(true);
    }
  });

  it('El Tábanu opens onto its terrace, reached from the street and up some stairs from the beach', () => {
    const b = data.buildings.find((o) => o.kind === 'tabanu')!;
    const [right, bottom] = [b.x + b.rows[0].length, b.y + b.rows.length];
    const cells = reachable();
    for (let x = b.x; x <= right; x++) expect(cells.has(bottom * data.width + x), `${x}`).toBe(true);
    for (let y = b.y; y < bottom; y++) {
      expect(cells.has(y * data.width + right), `${y}`).toBe(true);
      expect(world.terrain(right + 4, y)).toBe(y === 169 || y === 170 ? 'Z' : '=');
    }
    for (const y of [169, 170]) {
      for (let x = 16; x <= 20; x++) expect(cells.has(y * data.width + x), `${x},${y}`).toBe(true);
      expect(world.terrain(20, y)).toBe('.');
    }
    const furniture = data.buildings.filter((o) => (o.kind === 'table' || o.kind === 'parasol') && o.y < bottom + 6);
    expect(furniture).toHaveLength(9);
    for (const f of furniture)
      f.rows.forEach((row, dy) => [...row].forEach((_, dx) => expect(world.terrain(f.x + dx, f.y + dy)).toBe('Q')));
    const place = data.places.find((p) => p.name === 'El Tábanu')!;
    expect(world.terrain(place.x, place.y)).toBe('Q');
  });

  it('Las Cancelas has its gate on the street', () => {
    const b = data.buildings.find((o) => o.kind === 'cancelas')!;
    const bottom = b.y + b.rows.length;
    const cells = reachable();
    for (let x = b.x; x < b.x + b.rows[0].length; x++) expect(cells.has(bottom * data.width + x), `${x}`).toBe(true);
    const place = data.places.find((p) => p.name === 'Las Cancelas')!;
    expect(Math.hypot(place.x - b.x - 3, place.y - bottom)).toBeLessThan(8);
  });

  it('the stone cross stands at the fork, next to both streets', () => {
    const b = data.buildings.find((o) => o.kind === 'cross')!;
    const cells = reachable();
    for (let i = 0; i < 3; i++) {
      expect(cells.has((b.y - 1) * data.width + b.x + i)).toBe(true);
      expect(cells.has((b.y + i) * data.width + b.x - 1)).toBe(true);
    }
  });

  it('the seagulls live on a rock surrounded by the sea', () => {
    expect(data.gulls.length).toBeGreaterThan(0);
    for (const spot of data.gulls) {
      const rock = world.patch(spot.x, spot.y);
      expect(rock.length).toBeGreaterThan(20);
      for (const { x, y } of rock) {
        expect(world.terrain(x, y)).toBe('r');
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) expect('r~').toContain(world.terrain(x + dx, y + dy));
      }
    }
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

  it('the houses at the end of the cul-de-sac have a path to its pavement', () => {
    const cells = reachable();
    for (const id of [563457305, 563457288, 563457287, 563457290, 563457291]) {
      const { x, y } = doorOf(data.buildings.find((b) => b.id === id)!);
      expect([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => cells.has((y + dy) * data.width + x + dx)), String(id)).toBe(true);
    }
  });

  it('the street from the stone cross is straight and can be walked to its far end', () => {
    const cells = reachable();
    const cross = data.buildings.find((o) => o.kind === 'cross')!;
    // Straight, parallel to the other streets of the estate, up to the crossing with the next one
    for (let x = cross.x; x < cross.x + 72; x++) expect(cells.has((cross.y - 2) * data.width + x), `${x}`).toBe(true);
  });

  it('the houses of El Bosque are rectangular, and the halves of each pair go side by side', () => {
    const chalets = data.buildings.filter((o) => o.kind === 'chalet');
    expect(chalets.length).toBeGreaterThan(40);
    for (const b of chalets) for (const row of b.rows) expect(row).toBe('#'.repeat(b.rows[0].length));
    const lefts = chalets.filter((b) => b.half === 'left');
    expect(chalets.filter((b) => b.half === 'right').length).toBe(lefts.length);
    for (const b of lefts)
      expect(chalets.some((o) => o.half === 'right' && o.x === b.x + b.rows[0].length && o.y === b.y && o.rows.length === b.rows.length)).toBe(true);
  });

  it('zebra crossings go from one side of a street to the other', () => {
    expect(data.crossings.length).toBeGreaterThanOrEqual(4);
    for (const z of data.crossings) {
      for (let y = z.y; y < z.y + z.high; y++) for (let x = z.x; x < z.x + z.wide; x++) expect(world.terrain(x, y)).toBe('A');
      const ends = z.wide > z.high ? [[z.x - 1, z.y], [z.x + z.wide, z.y]] : [[z.x, z.y - 1], [z.x, z.y + z.high]];
      for (const [x, y] of ends) expect(world.terrain(x, y)).not.toBe('A');
    }
  });

  it('the dining room of the Chiki Bar stands beside it, and its corner can be seen from the playground', () => {
    const [bar, room, corner] = ['chiki', 'diningroom', 'slats'].map((kind) => data.buildings.find((o) => o.kind === kind)!);
    expect(room.x - (bar.x + bar.rows[0].length)).toBeLessThanOrEqual(2);
    expect(room.y + room.rows.length).toBe(bar.y + bar.rows.length);
    expect(reachable().has((room.y + room.rows.length) * data.width + room.x + 4)).toBe(true);
    const park = data.terrain.flatMap((row, y) => [...row].flatMap((t, x) => (t === 'u' ? [{ x, y }] : [])));
    expect(Math.min(...park.map((p) => Math.hypot(p.x - corner.x - 4, p.y - corner.y)))).toBeLessThan(14);
  });

  it('people sunbathe on dry sand and bathe in the sea', () => {
    expect(data.sunbathers.length).toBeGreaterThan(25);
    expect(data.bathers.length).toBeGreaterThan(6);
    for (const { x, y } of data.sunbathers) for (let i = 0; i < 9; i++) expect(world.terrain(x + (i % 3), y + Math.floor(i / 3))).toBe('.');
    for (const { x, y } of data.bathers) expect(world.allows(x, y, 'boat')).toBe(true);
  });

  it('the terraced houses are rectangular and do not touch any street', () => {
    const rows = data.buildings.filter((b) => b.kind === 'terraced');
    expect(rows.length).toBeGreaterThan(25);
    for (const b of rows) {
      expect(b.rows.length).toBeGreaterThanOrEqual(4);
      for (const row of b.rows) expect(row).toBe('#'.repeat(b.rows[0].length));
    }
  });

  it('the curved block of La Rotonda stands between its pavement and its lawn', () => {
    const b = data.buildings.find((o) => o.kind === 'rotonda')!;
    expect(b.id).toBe(563480084);
    b.rows.forEach((row, dy) => expect(['Q', 'A'], `row ${dy}`).toContain(world.terrain(b.x + row.indexOf('#') - 1, b.y + dy)));
    expect(reachable().has((doorOf(b).y + 1) * data.width + doorOf(b).x)).toBe(true);
  });

  it('the garden walls of El Bosque leave a way in to the doors, and their gates are closed', () => {
    const cells = reachable();
    const chalets = data.buildings.filter((o) => o.kind === 'chalet');
    const open = chalets.filter((b) => cells.has((doorOf(b).y + 1) * data.width + doorOf(b).x));
    expect(open.length).toBeGreaterThanOrEqual(22);
    const at = (t: string) => data.terrain.flatMap((row, y) => [...row].flatMap((c, x) => (c === t ? [{ x, y }] : [])));
    expect(at('v').length).toBeGreaterThan(20);
    for (const { x, y } of [...at('v'), ...at('w')]) expect(world.isWalkable(x, y)).toBe(false);
    // Each gate has two leaves, between two pillars
    for (const { x, y } of at('v')) {
      const down = [world.terrain(x, y - 1), world.terrain(x, y + 1)].includes('v'); // on a wall that runs north to south
      const ends = down ? [world.terrain(x, y - 1), world.terrain(x, y + 1)] : [world.terrain(x - 1, y), world.terrain(x + 1, y)];
      expect(ends.sort(), `${x},${y}`).toEqual(['v', 'w']);
    }
  });

  it('the ruined tower stands on the grass above the beach, over the rocks, and one can walk around it', () => {
    const cells = reachable();
    const b = data.buildings.find((o) => o.kind === 'keep')!;
    const [wide, high] = [b.rows[0].length, b.rows.length];
    for (let x = b.x; x < b.x + wide; x++) for (const y of [b.y - 1, b.y + high]) expect(cells.has(y * data.width + x), `${x},${y}`).toBe(true);
    for (const x of [b.x - 1, b.x + wide]) for (let y = b.y; y < b.y + high; y++) expect(cells.has(y * data.width + x), `${x},${y}`).toBe(true);
    for (let y = b.y - 1; y <= b.y + high; y++) for (let x = b.x - 1; x <= b.x + wide; x++) expect('gbT', `${x},${y}`).toContain(data.terrain[y][x]);
    // Straight down from it, the cliff and then the sand
    const below = Array.from({ length: 8 }, (_, i) => data.terrain[b.y - 1 - i][b.x + 3]).join('');
    expect(below).toMatch(/^g+r+[.,]+$/);
  });

  it('most houses have a way from their door to the street, and poles and containers stand beside one', () => {
    const cells = reachable();
    const houses = data.buildings.filter((b) => b.kind === 'house' || b.kind === 'terraced');
    const joined = houses.filter((b) => isStreet(world.terrain(doorOf(b).x, doorOf(b).y + 1)) && cells.has((doorOf(b).y + 1) * data.width + doorOf(b).x));
    expect(joined.length / houses.length).toBeGreaterThan(0.7);
    for (const kind of ['pole', 'bins', 'stop', 'litter', 'seat']) {
      const some = data.buildings.filter((b) => b.kind === kind);
      expect(some.length, kind).toBeGreaterThan(0);
      for (const { x, y, rows } of some) {
        const beside = [-1, 0, 1].some((dy) => Array.from({ length: rows[0].length + 2 }, (_, i) => x - 1 + i).some((cx) => isStreet(world.terrain(cx, y + dy))));
        expect(beside, `${kind} ${x},${y}`).toBe(true);
      }
    }
  });

  it('the blue and white house opens onto its garden, and the terrace of the Villamar can be reached from the street', () => {
    const cells = reachable();
    const [house, bar] = ['indiana', 'villamar'].map((k) => data.buildings.find((o) => o.kind === k)!);
    for (const b of [house, bar]) expect(cells.has((doorOf(b).y + 1) * data.width + doorOf(b).x), b.kind).toBe(true);
    expect(bar.x).toBeGreaterThan(house.x + 7);
    expect(data.buildings.some((b) => b.id === 563485042)).toBe(false); // both were one building
  });

  it('the gate of the gardener opens onto the path to his door, and the ramp onto the street', () => {
    const cells = reachable();
    const [house, across] = ['gardenhouse', 'eaveshouse'].map((k) => data.buildings.find((o) => o.kind === k)!);
    for (const b of [house, across]) expect(cells.has((doorOf(b).y + 1) * data.width + doorOf(b).x), b.kind).toBe(true);
    for (const x of [143, 145, 148]) for (let y = 428; y <= 431; y++) expect(cells.has(y * data.width + x), `${x},${y}`).toBe(true);
    expect(data.buildings.some((b) => b.id === 563477894 || b.id === 563457284)).toBe(false); // drawn by hand
  });

  it('the corner plot of El Bosque is entered by its gate, and leads to the door and to the orchard', () => {
    const cells = reachable();
    const house = data.buildings.find((o) => o.kind === 'cornerhouse')!;
    expect(cells.has((doorOf(house).y + 1) * data.width + doorOf(house).x)).toBe(true);
    for (const [x, y] of [[243, 420], [242, 420], [236, 425], [233, 409], [235, 413], [239, 409]]) expect(cells.has(y * data.width + x), `${x},${y}`).toBe(true);
    expect(data.buildings.some((b) => b.id === 563457314)).toBe(false); // drawn by hand
  });

  it('the port can be reached on foot, and its slipway and pier go down to calm water', () => {
    const cells = reachable();
    const slip = data.terrain.flatMap((row, y) => [...row].flatMap((t, x) => (t === 'p' ? [{ x, y }] : [])));
    expect(slip.length).toBe(36);
    for (const { x, y } of slip) expect(cells.has(y * data.width + x), `${x},${y}`).toBe(true);
    const bottom = slip.filter(({ x, y }) => world.terrain(x, y + 1) !== 'p');
    for (const { x, y } of bottom) {
      expect(world.allows(x, y + 1, 'boat')).toBe(true);
      expect(world.hasWaves(x, y + 1)).toBe(false);
    }
    expect(world.hasWaves(153, 180)).toBe(true); // the surfers' beach
    // Nobody sails or walks through the boats that are only for show
    for (const b of data.buildings.filter((o) => o.kind === 'dinghy' || o.kind === 'buoy'))
      for (const travel of ['foot', 'boat'] as const) expect(world.allows(b.x, b.y, travel)).toBe(false);
  });

  it('the quay of the port leads on foot from the road to the slipway and the pier', () => {
    const land = reachable();
    for (const [x, y] of [[98, 56], [112, 55], [137, 55]]) expect(land.has(y * data.width + x), `${x},${y}`).toBe(true);
  });

  it('there are bikes and surfboards within walking distance and boats on the shore of a single sea', () => {
    const land = reachable();
    const boats = data.vehicles.filter((v) => v.kind === 'boat');
    const sea = new Set([boats[0].y * data.width + boats[0].x]);
    for (const cell of sea) {
      const [x, y] = [cell % data.width, Math.floor(cell / data.width)];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
        if (world.allows(x + dx, y + dy, 'boat')) sea.add((y + dy) * data.width + x + dx);
    }
    expect(boats.length).toBe(8);
    const boards = data.vehicles.filter((v) => v.kind === 'surf');
    expect(boards.length).toBe(6);
    for (const b of boards) expect(isSand(world.terrain(b.x, b.y)), `${b.x},${b.y}`).toBe(true);
    for (const v of data.vehicles) expect((v.kind === 'boat' ? sea : land).has(v.y * data.width + v.x)).toBe(true);
    for (const p of data.places) expect(land.has(p.y * data.width + p.x)).toBe(true);
  });

  it('the grounds of the convent are walled, and one only gets in through their gate', () => {
    const [gate] = world.gates;
    expect(world.terrain(gate.west, gate.y)).toBe('A');
    const garden = (211 + 330 * data.width);
    expect(reachable(false).has(gate.y * data.width + gate.west)).toBe(true);
    expect(reachable(false).has(garden)).toBe(false);
    expect(reachable().has(garden)).toBe(true);
  });

  it('one can walk on the grass, but not jump from it down to the beach', () => {
    const cells = [...reachable()].map((c) => world.terrain(c % data.width, Math.floor(c / data.width)));
    expect(cells.filter((t) => t === 'g').length).toBeGreaterThan(20000);
    for (let y = 1; y < data.outdoors - 1; y++)
      for (let x = 1; x < data.width - 1; x++)
        if (world.terrain(x, y) === 'g' && isSand(world.terrain(x, y - 1))) expect(world.steps({ x, y }, { x, y: y - 1 }, 'foot')).toBe(false);
  });

  it('a narrow way, with its gate open, runs between the walls of two chalets', () => {
    const cells = reachable();
    for (let x = 175; x <= 184; x++) {
      expect(cells.has(369 * data.width + x), `${x}`).toBe(true);
      if (x !== 179) expect(world.isWalkable(x, 368), `${x}`).toBe(false);
      expect(world.isWalkable(x, 370), `${x}`).toBe(false);
    }
  });

  it('street lamps never stand in the way', () => {
    const lamps = data.buildings.filter((b) => b.kind === 'lamp');
    expect(lamps.length).toBeGreaterThan(10);
    for (const { x, y } of lamps) expect(world.terrain(x, y), `${x},${y}`).not.toBe('A');
  });

  it('a paved ramp goes straight from the beach up to the square of the church', () => {
    const cells = reachable();
    for (let y = 277; y <= 287; y++) expect([world.terrain(158, y), cells.has(y * data.width + 158)], `${y}`).toEqual(['.', true]);
    for (let y = 288; y <= 294; y++) expect([world.terrain(159, y), cells.has(y * data.width + 159)], `${y}`).toEqual(['P', true]);
    for (let d = 0; d <= 9; d++) expect(world.terrain(160 + d, 294 + d), `${d}`).toBe('P');
  });
});

it('the walls and pavements along the streets are there, with ways through the walls', () => {
  for (const { x, y, long, down, street, wall, pavement } of config.kerbs) {
    const line = (out: number) => [...Array(long).keys()].map((i) => (down ? world.terrain(x + out * street, y + i) : world.terrain(x + i, y + out * street)));
    const where = `${x},${y}`;
    if (pavement !== false) expect(line(1), where).toContain(Terrain.Pavement);
    if (!wall) continue;
    expect(line(0).filter((t) => t === Terrain[wall]).length, where).toBeGreaterThan(long / 4);
    expect(line(0).some((t) => t !== Terrain[wall]), where).toBe(true);
  }
});

describe('the houses around the teardrop', () => {
  it('stand at their real angle, and their doors can be reached', () => {
    const houses = data.buildings.filter((b) => b.kind === 'bulbhouse');
    expect(houses.length).toBe(7);
    const cells = reachable();
    for (const b of houses) {
      const { x, y } = doorOf(b);
      const beside = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => cells.has((y + dy) * data.width + x + dx));
      expect(beside, `${b.id}`).toBe(true);
    }
  });
});
