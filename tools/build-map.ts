/** Turns data/osm.json into the game's tile grid (src/map.json). */
import { readFileSync, writeFileSync } from 'node:fs';
import { hash } from '../src/core/route.ts';
import { type Interior, type InteriorKind, isFloor, PLANS } from '../src/core/interiors.ts';
import { BEND, bendAt } from '../src/core/bends.ts';
import { doorOf, fenceBearing, insideIsland, isSand, isLawn, isStreet, isWalkableTerrain, Terrain, type Building, type BuildingKind, type Court, type Crossing, type Fence, type Gardens, type Drive, type Island } from '../src/core/map.ts';
import { config } from './config.ts';
import { dragBy, FENCES, straighten, STREETS, type Pt } from './straighten.ts';

type Tags = Record<string, string>;
type OsmNode = { type: 'node'; id: number; lat: number; lon: number; tags?: Tags };
type OsmWay = { type: 'way'; id: number; nodes: number[]; tags?: Tags };
type OsmRelation = { type: 'relation'; id: number; members: { type: string; ref: number; role: string }[]; tags: Tags };
type Shape = { id: number; tags: Tags; rings: Pt[][]; nodes: number[] };

/** What streets and beaches are made of: one can walk on the grass too, but nothing is laid out counting on it. */
const firm = (t: string) => isWalkableTerrain(t) && !isLawn(t);

const { bounds, metersPerTile } = config;
const M_PER_LAT = 111_132;
const M_PER_LON = 111_320 * Math.cos((((bounds.south + bounds.north) / 2) * Math.PI) / 180);
const width = Math.round(((bounds.east - bounds.west) * M_PER_LON) / metersPerTile);
const height = Math.round(((bounds.north - bounds.south) * M_PER_LAT) / metersPerTile);

/** Real coordinates to tiles (fractional; the centre of cell x is at x + 0.5). */
const project = (lat: number, lon: number): Pt => [
  ((lon - bounds.west) * M_PER_LON) / metersPerTile,
  ((bounds.north - lat) * M_PER_LAT) / metersPerTile,
];

// ---------- Reading ----------

const { elements } = JSON.parse(readFileSync(new URL('../data/osm.json', import.meta.url), 'utf8')) as {
  elements: (OsmNode | OsmWay | OsmRelation)[];
};
const ortho = JSON.parse(readFileSync(new URL('../data/ortho.json', import.meta.url), 'utf8')) as {
  bounds: typeof bounds;
  metersPerCell: number;
  roofs: Record<string, 'tile' | 'slate'>;
  vegetation: string[];
};
const original = new Map<number, Pt>();
const ways = new Map<number, OsmWay>();
for (const e of elements) {
  if (e.type === 'node') original.set(e.id, project(e.lat, e.lon));
  if (e.type === 'way') ways.set(e.id, e);
}

// ---------- Straight streets ----------

const METERS: Record<string, number> = {
  tertiary: 6,
  unclassified: 4.5,
  residential: 4.5,
  service: 3.5,
  pedestrian: 4,
  track: 3,
  footway: 3,
  path: 3,
  steps: 3,
};
const roads = [...ways.values()].filter(
  (w) => w.tags && w.tags.highway in METERS && w.tags.area !== 'yes' && w.tags.surface !== 'sand',
);
const roadNodes = roads.map((w) => w.nodes.filter((id) => original.has(id)));
const real = (id: number) => original.get(id)!;
const upright = config.upright.map(({ lon, nodes }) => ({ x: Math.floor(project(bounds.north, lon)[0]), nodes }));
const tileAt = ([lat, lon]: [number, number]): Pt => project(lat, lon).map(Math.floor) as Pt;
const bends = config.bends.map(({ from, to, by, end }) => ({ from, to, by: by.map(tileAt), end: end && tileAt(end) }));
const straight = straighten(roadNodes, real, STREETS, config.level, upright, bends);
for (const id of config.lateTurns) {
  const line = straight.lines[roads.findIndex((w) => w.id === id)].at(-1)!;
  const [a, b, c] = line.slice(-3);
  line[line.length - 2] = [a[0] + c[0] - b[0], a[1] + c[1] - b[1]];
}
const shifted = config.shifted.flatMap(({ east, points }) =>
  points.map(([lat, lon]) => {
    const [x, y] = project(lat, lon);
    return { from: [x, y] as Pt, to: [x + east, y] as Pt };
  }),
);
// Everything else follows the streets: beach, walls, houses...
const near = dragBy([...straight.controls, ...shifted]);
// ...but the streets and houses moved by hand only drag along what is close to them.
const usual = straighten(roadNodes, real, STREETS, config.level).controls;
const far = dragBy(usual);
const byHand = [...straight.controls.filter(({ to }, i) => Math.hypot(to[0] - usual[i].to[0], to[1] - usual[i].to[1]) > 1), ...shifted];
const REACHED = { fully: 12, partly: 24 };
function drag(p: Pt): Pt {
  const away = Math.min(...byHand.map(({ from }) => Math.hypot(from[0] - p[0], from[1] - p[1])));
  const part = Math.min(1, Math.max(0, (REACHED.partly - away) / (REACHED.partly - REACHED.fully)));
  const [a, b] = [near(p), far(p)];
  return [b[0] + (a[0] - b[0]) * part, b[1] + (a[1] - b[1]) * part];
}
const nodes = new Map<number, Pt>();
for (const [id, p] of original) {
  const [dx, dy] = drag(p);
  nodes.set(id, [p[0] + dx, p[1] + dy]);
}
const points = (ids: number[]) => ids.map((id) => nodes.get(id)).filter((p): p is Pt => !!p);
const isClosed = (ids: number[]) => ids.length > 3 && ids[0] === ids.at(-1);

/** Where the outline of something ends up if it moves as a whole, undistorted. */
function carried(ids: number[]): Pt[] {
  const pts = ids.map((id) => original.get(id)).filter((p): p is Pt => !!p);
  const [dx, dy] = drag([0, 1].map((k) => pts.reduce((n, p) => n + p[k], 0) / pts.length) as Pt);
  return pts.map(([x, y]) => [x + dx, y + dy]);
}

/** Joins loose segments into closed rings. */
function joinRings(parts: number[][]): number[][] {
  const pending = parts.map((p) => [...p]);
  const rings: number[][] = [];
  while (pending.length) {
    const ring = pending.pop()!;
    while (ring[0] !== ring.at(-1)) {
      const end = ring.at(-1);
      const i = pending.findIndex((p) => p[0] === end || p.at(-1) === end);
      if (i < 0) break;
      const next = pending.splice(i, 1)[0];
      if (next[0] !== end) next.reverse();
      ring.push(...next.slice(1));
    }
    if (isClosed(ring)) rings.push(ring);
  }
  return rings;
}

const shapes: Shape[] = [];
const lines: { tags: Tags; pts: Pt[]; ids: number[] }[] = [];
for (const e of elements) {
  if (e.type === 'way' && e.tags) {
    lines.push({ tags: e.tags, pts: points(e.nodes), ids: e.nodes.filter((id) => nodes.has(id)) });
    if (isClosed(e.nodes)) shapes.push({ id: e.id, tags: e.tags, rings: [e.tags.leisure === 'swimming_pool' ? carried(e.nodes) : points(e.nodes)], nodes: e.nodes });
  } else if (e.type === 'relation') {
    const rings = joinRings(e.members.flatMap((m) => (m.type === 'way' && ways.has(m.ref) ? [ways.get(m.ref)!.nodes] : [])));
    shapes.push({ id: e.id, tags: e.tags, rings: rings.map(points), nodes: rings.flat() });
  }
}

// ---------- Geometry ----------

/** Even-odd rule, so inner rings (courtyards) stay empty. */
function contains(rings: Pt[][], x: number, y: number): boolean {
  let inside = false;
  for (const ring of rings)
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i];
      const [xj, yj] = ring[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
  return inside;
}

function bbox(pts: Pt[]) {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return {
    x0: Math.floor(Math.min(...xs)),
    y0: Math.floor(Math.min(...ys)),
    x1: Math.ceil(Math.max(...xs)),
    y1: Math.ceil(Math.max(...ys)),
  };
}

function distToSegment(x: number, y: number, [ax, ay]: Pt, [bx, by]: Pt): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len = dx * dx + dy * dy;
  const t = len ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / len)) : 0;
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}

/** Closed convex outline: a clean edge with no spikes. */
function hull(pts: Pt[]): Pt[] {
  const sorted = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: Pt[]) => {
    const out: Pt[] = [];
    for (const p of list) {
      while (out.length > 1) {
        const [a, b] = out.slice(-2);
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        out.pop();
      }
      out.push(p);
    }
    return out.slice(0, -1);
  };
  const ring = [...half(sorted), ...half(sorted.reverse())];
  return [...ring, ring[0]];
}

const grid: string[][] = Array.from({ length: height }, () => Array<string>(width).fill(Terrain.Grass));
const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height;

function eachCell(b: ReturnType<typeof bbox>, fn: (x: number, y: number) => void) {
  for (let y = Math.max(0, b.y0); y < Math.min(height, b.y1); y++)
    for (let x = Math.max(0, b.x0); x < Math.min(width, b.x1); x++) fn(x, y);
}

function fill(shape: Shape, tile: string | ((x: number, y: number) => string)) {
  if (!shape.rings.length) return;
  eachCell(bbox(shape.rings.flat()), (x, y) => {
    if (contains(shape.rings, x + 0.5, y + 0.5)) grid[y][x] = typeof tile === 'string' ? tile : tile(x, y);
  });
}

/** Draws a line with some width. Always leaves a continuous path with no diagonal gaps. */
function stroke(pts: Pt[], tiles: number, paint: (x: number, y: number) => void) {
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]];
    const box = bbox([a, b]);
    const r = tiles / 2;
    const pad = Math.ceil(r);
    eachCell({ x0: box.x0 - pad, y0: box.y0 - pad, x1: box.x1 + pad, y1: box.y1 + pad }, (x, y) => {
      if (distToSegment(x + 0.5, y + 0.5, a, b) <= r) paint(x, y);
    });
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 4) || 1;
    let [px, py] = [Math.floor(a[0]), Math.floor(a[1])];
    for (let s = 0; s <= steps; s++) {
      const x = Math.floor(a[0] + ((b[0] - a[0]) * s) / steps);
      const y = Math.floor(a[1] + ((b[1] - a[1]) * s) / steps);
      if (x !== px && y !== py && inside(x, py)) paint(x, py);
      if (inside(x, y)) paint(x, y);
      [px, py] = [x, y];
    }
  }
}

// ---------- Sea ----------

/** In OSM the coastline is drawn with land on the left and water on the right. */
const coast: [Pt, Pt][] = lines
  .filter((l) => l.tags.natural === 'coastline')
  .flatMap((l) => l.pts.slice(1).map((p, i): [Pt, Pt] => [l.pts[i], p]));

function isSea(x: number, y: number): boolean {
  let best = Infinity;
  let bestOffset = 0;
  let side = 0;
  for (const [a, b] of coast) {
    const d = distToSegment(x, y, a, b);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const cross = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / len;
    // At a vertex two segments tie: the one facing the point more directly wins.
    if (d < best - 1e-6 || (d < best + 1e-6 && Math.abs(cross) > bestOffset)) {
      best = d;
      bestOffset = Math.abs(cross);
      side = cross;
    }
  }
  return side > 0; // with y pointing down, positive is the right-hand side
}

// ---------- Terrain, bottom to top ----------

const sea = grid.map((row, y) => row.map((_, x) => coast.length > 0 && isSea(x + 0.5, y + 0.5)));
eachCell({ x0: 0, y0: 0, x1: width, y1: height }, (x, y) => {
  if (sea[y][x]) grid[y][x] = Terrain.Sea;
});

const replaced = new Set(config.layouts.flatMap((l) => l.instead));
const fillWhere = (key: string, value: string, tile: Parameters<typeof fill>[1]) =>
  shapes.filter((s) => s.tags[key] === value && !replaced.has(s.id)).forEach((s) => fill(s, tile));
const onLand = (tile: string) => (x: number, y: number) => (sea[y][x] ? Terrain.Sea : tile);

fillWhere('landuse', 'meadow', Terrain.Meadow);
fillWhere('natural', 'wood', onLand(Terrain.Wood));
fillWhere('natural', 'scrub', onLand(Terrain.Scrub));
fillWhere('natural', 'bare_rock', Terrain.Rock);
fillWhere('landuse', 'cemetery', Terrain.Cemetery);

// OSM beaches reach the low-tide line: whatever lies beyond the coastline is wet sand.
const beach = (x: number, y: number) => (sea[y][x] ? Terrain.WetSand : Terrain.Sand);
fillWhere('natural', 'beach', beach);
fillWhere('natural', 'sand', beach);

// Where land meets the sea or the tidal flat with no dry beach in between, there is rock.
const natural = new Set<string>([Terrain.Grass, Terrain.Meadow, Terrain.Scrub, Terrain.Wood]);
const beforeCliffs = grid.map((r) => [...r]);
eachCell({ x0: 0, y0: 0, x1: width, y1: height }, (x, y) => {
  if (!natural.has(beforeCliffs[y][x])) return;
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++) {
      const near = beforeCliffs[y + dy]?.[x + dx];
      const steps = Math.abs(dx) + Math.abs(dy);
      if ((steps <= 2 && near === Terrain.Sea) || (steps <= 1 && near === Terrain.WetSand)) grid[y][x] = Terrain.Rock;
    }
});

fillWhere('leisure', 'swimming_pool', Terrain.Pool);
fillWhere('leisure', 'pitch', Terrain.Pitch);
for (const e of elements)
  if (e.type === 'node' && e.tags?.natural === 'tree') {
    const [x, y] = nodes.get(e.id)!.map(Math.floor);
    if (inside(x, y) && natural.has(grid[y][x])) grid[y][x] = Terrain.Wood;
  }

/** Hedges and walls are straightened too, so they run parallel to the streets. */
function strokeStraight(wanted: (tags: Tags) => boolean, tile: string) {
  const chosen = lines.filter((l) => wanted(l.tags)).map((l) => l.ids);
  for (const pts of straighten(chosen, (id) => nodes.get(id)!, FENCES).lines.flat())
    stroke(pts.map(([x, y]): Pt => [x + 0.5, y + 0.5]), 0, (x, y) => natural.has(grid[y][x]) && (grid[y][x] = tile));
}
strokeStraight((t) => t.natural === 'tree_row', Terrain.Wood);
strokeStraight((t) => t.barrier === 'wall' || t.barrier === 'fence', Terrain.Wall);

// ---------- Streets ----------

function roadTile(tags: Tags): string {
  if (tags.highway === 'steps') return Terrain.Steps;
  if (tags.highway === 'pedestrian') return Terrain.Square;
  const paved = /pav|concrete|sett|cobble/.test(tags.surface ?? '');
  if (['track', 'path', 'footway'].includes(tags.highway)) return paved ? Terrain.Paved : Terrain.Path;
  // For a road, «paved» only says that it is not a dirt track; by the church it really has stone slabs
  return /^(paving|concrete|sett|cobble)/.test(tags.surface ?? '') || tags.name?.startsWith('Plaza') ? Terrain.Paved : Terrain.Asphalt;
}

fillWhere('amenity', 'parking', Terrain.Parking);
for (const s of shapes) if (s.tags.highway && s.tags.area === 'yes') fill(s, Terrain.Square);

/** Tiles of the streets with pavements. */
const avenue = new Set<string>();
// Narrow ones first, so the main street wins at crossings.
roads
  .map((w, i) => ({ id: w.id, tags: w.tags!, parts: straight.lines[i] }))
  .filter(({ id }) => !replaced.has(id))
  .sort((a, b) => METERS[a.tags.highway] - METERS[b.tags.highway])
  .forEach(({ id, tags, parts }) => {
    const tile = roadTile(tags);
    const wide = Math.max(2, Math.round(METERS[tags.highway] / metersPerTile));
    const before = Math.floor(wide / 2);
    for (const pts of parts)
      for (let i = 1; i < pts.length; i++) {
        // A diagonal goes tile by tile; the rest, in one go
        const [[x0, y0], [x1, y1]] = [pts[i - 1], pts[i]];
        const steps = x0 !== x1 && y0 !== y1 ? Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) : 1;
        const at = (n: number): Pt => [Math.round(x0 + ((x1 - x0) * n) / steps), Math.round(y0 + ((y1 - y0) * n) / steps)];
        for (let n = 0; n < steps; n++) {
          const b = bbox(steps > 1 ? [at(n)] : [pts[i - 1], pts[i]]);
          eachCell({ x0: b.x0 - before, y0: b.y0 - before, x1: b.x1 - before + wide, y1: b.y1 - before + wide }, (x, y) => {
            // A parking aisle does not overwrite the car park itself or a square.
            const keep = grid[y][x] === Terrain.Square || (grid[y][x] === Terrain.Parking && tags.highway === 'service');
            if (!keep) grid[y][x] = tile;
            if (config.pavements.includes(id)) avenue.add(`${x},${y}`);
          });
        }
      }
  });

// The loop at the end of a street is a paved bulb with a planted island and its tree in the middle.
const islands: Island[] = [];
for (const { ring } of straight.loops) {
  // In the middle, a teardrop island with its tip towards the entrance.
  const lane = hull(ring.slice(1, -2).map(([x, y]): Pt => [x + 0.5, y + 0.5]));
  const box = bbox(lane);
  const [mx, my] = [Math.round(box.x0 + box.x1) / 2, Math.round(box.y0 + box.y1) / 2];
  const [ex, ey] = [ring[0][0] - mx, ring[0][1] - my];
  const toward = Math.abs(ex) >= Math.abs(ey) ? { x: Math.sign(ex), y: 0 } : { x: 0, y: Math.sign(ey) };
  const [radius, length] = [2, 5.5];
  const back = (length - radius) / 2; // centres the whole shape, not the circle
  const bulb = { x: mx, y: my, road: 7, outer: 8.25 };
  const island: Island = { x: mx - toward.x * back, y: my - toward.y * back, radius, length, toward, bulb };
  islands.push(island);
  eachCell({ x0: Math.floor(mx - 9), y0: Math.floor(my - 9), x1: Math.ceil(mx + 9), y1: Math.ceil(my + 9) }, (x, y) => {
    if (!isStreet(grid[y][x]) && Math.hypot(x + 0.5 - mx, y + 0.5 - my) <= bulb.outer) grid[y][x] = Terrain.Bulb;
    let covered = 0;
    for (let i = 0; i < 16; i++) if (insideIsland(island, x + ((i % 4) + 0.5) / 4, y + (Math.floor(i / 4) + 0.5) / 4)) covered++;
    if (covered >= 5) grid[y][x] = Terrain.Island;
  });
}

// ---------- Leftovers ----------

// Straightening can open a gap between a square or car park and its street: close it.
const beforeGaps = grid.map((r) => [...r]);
eachCell({ x0: 0, y0: 0, x1: width, y1: height }, (x, y) => {
  const tile = beforeGaps[y][x];
  if (tile !== Terrain.Square && tile !== Terrain.Parking) return;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
    for (let gap = 1; gap <= 4; gap++) {
      const next = beforeGaps[y + dy * gap]?.[x + dx * gap];
      if (next === Terrain.Grass || next === Terrain.Wall) continue;
      if (next && isStreet(next)) for (let i = 1; i < gap; i++) grid[y + dy * i][x + dx * i] = tile;
      break;
    }
});

// The grid leaves scraps of grass between a promenade and the beach, or stray holes in the streets.
const beforeTrim = grid.map((r) => [...r]);
eachCell({ x0: 0, y0: 0, x1: width, y1: height }, (x, y) => {
  const tile = beforeTrim[y][x];
  if (tile !== Terrain.Grass && tile !== Terrain.Path) return;
  const around = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => beforeTrim[y + dy]?.[x + dx] ?? Terrain.Grass));
  if (tile === Terrain.Path) {
    if (around.filter((t) => t === Terrain.Square).length >= 5) grid[y][x] = Terrain.Square;
    return;
  }
  const street = around.filter((t) => isStreet(t) && t !== Terrain.Path);
  if (street.length && around.includes(Terrain.Sand)) grid[y][x] = Terrain.Sand;
  else if (street.length >= 6 && !street.includes(Terrain.Bulb)) grid[y][x] = street[0];
});

for (const { lat, lon, wide, high } of config.slabs) {
  const [x0, y0] = tileAt([lat, lon]);
  eachCell({ x0, y0, x1: x0 + wide, y1: y0 + high }, (x, y) => {
    if (grid[y][x] === Terrain.Asphalt || grid[y][x] === Terrain.Steps) grid[y][x] = Terrain.Paved;
  });
}

// ---------- Places laid out by hand ----------

const lawn = new Set<string>(); // only the trees set by hand, no bushes
const raked = new Set<string>(); // sand set by hand, without loose rocks
const courts: Court[] = [];
for (const { lat, lon, parts } of config.layouts) {
  const [x0, y0] = project(lat, lon).map(Math.floor);
  for (const [tile, dx, dy, wide, high] of parts) {
    if (tile === Terrain.Pitch) courts.push({ x: x0 + dx, y: y0 + dy, wide, high });
    eachCell({ x0: x0 + dx, y0: y0 + dy, x1: x0 + dx + wide, y1: y0 + dy + high }, (x, y) => {
      grid[y][x] = tile;
      if (natural.has(tile)) lawn.add(`${x},${y}`);
      if (isSand(tile)) raked.add(`${x},${y}`);
    });
  }
}

// ---------- Buildings ----------

function kindOf(tags: Tags, tiles: number): BuildingKind {
  if (tags.building === 'monastery') return 'convent';
  if (tags.building === 'church') return 'church';
  if (tags.tourism === 'hotel') return 'hotel';
  if (tags.pipeline === 'substation') return 'pumping';
  return tiles * metersPerTile ** 2 < 30 ? 'shed' : 'house';
}

// Buildings that share nodes are attached: treat them as one block.
const buildingShapes = shapes.filter((s) => s.tags.building && s.rings.length && !replaced.has(s.id));
const blocks: Shape[][] = [];
for (const s of buildingShapes) {
  const ids = new Set(s.nodes);
  const touching = blocks.filter((b) => b.some((o) => o.nodes.some((n) => ids.has(n))));
  touching.forEach((b) => blocks.splice(blocks.indexOf(b), 1));
  blocks.push([s, ...touching.flat()]);
}

/** Dominant angle of the walls relative to the grid, between -45° and 45°. */
function tilt(block: Shape[]): number {
  let sin = 0;
  let cos = 0;
  for (const ring of block.flatMap((s) => s.rings))
    for (let i = 1; i < ring.length; i++) {
      const dx = ring[i][0] - ring[i - 1][0];
      const dy = ring[i][1] - ring[i - 1][1];
      const a = Math.atan2(dy, dx) * 4;
      sin += Math.sin(a) * Math.hypot(dx, dy);
      cos += Math.cos(a) * Math.hypot(dx, dy);
    }
  return Math.atan2(sin, cos) / 4;
}

// A building moves as a whole, undistorted, with the ground beneath it.
for (const block of blocks) {
  const pts = block.flatMap((s) => s.nodes.map((id) => original.get(id)).filter((p): p is Pt => !!p));
  const center: Pt = [pts.reduce((n, p) => n + p[0], 0) / pts.length, pts.reduce((n, p) => n + p[1], 0) / pts.length];
  const [dx, dy] = drag(center);
  for (const s of block) {
    const home = new Map(s.nodes.map((id) => [nodes.get(id), original.get(id)]));
    s.rings = s.rings.map((r) => r.map((p): Pt => [home.get(p)![0] + dx, home.get(p)![1] + dy]));
  }
}

/** How many tiles a building may shift to avoid sitting on a street or another house. */
const REACH = 7;
const SIDES: Pt[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const occupied = new Map<string, number>(); // cell -> block
const buildings: Building[] = [];
type Cell = { x: number; y: number; shape: Shape };

function area(ring: Pt[]): number {
  let twice = 0;
  for (let i = 1; i < ring.length; i++) twice += ring[i - 1][0] * ring[i][1] - ring[i][0] * ring[i - 1][1];
  return Math.abs(twice) / 2;
}
/** Small and medium houses of the estate; the large ones already fill their plot. */
const isRoomy = (block: Shape[]) =>
  block.some((s) => s.tags['addr:street'] === config.roomy.street) && block.every((s) => area(s.rings[0]) < config.roomy.below);

function rasterize(block: Shape[], angle: number): Cell[] {
  const all = block.flatMap((s) => s.rings.flat());
  const box = bbox(all);
  const cx = (box.x0 + box.x1) / 2;
  const cy = (box.y0 + box.y1) / 2;
  const [s, c] = [Math.sin(-angle), Math.cos(-angle)];
  const grow = isRoomy(block) ? config.roomy : { wide: 1, high: 1 };
  const turn = ([x, y]: Pt): Pt => [
    cx + ((x - cx) * c - (y - cy) * s) * grow.wide,
    cy + ((x - cx) * s + (y - cy) * c) * grow.high,
  ];
  const turned = block.map((shape) => ({ shape, rings: shape.rings.map((r) => r.map(turn)) }));
  // The church sits inside the convent: small buildings take priority.
  turned.sort((a, b) => a.shape.rings.flat().length - b.shape.rings.flat().length);
  const b = bbox(all.map(turn));
  const cells: Cell[] = [];
  for (let y = b.y0; y < b.y1; y++)
    for (let x = b.x0; x < b.x1; x++) {
      const hit = turned.find((t) => contains(t.rings, x + 0.5, y + 0.5));
      if (hit) cells.push({ x, y, shape: hit.shape });
    }
  return cells;
}

type Spot = { x: number; y: number };

/** Removes protrusions under 3 tiles; if little of the house is left, uses a rectangle of the same area. */
function tidy(cells: Spot[], isFree: (x: number, y: number) => boolean): Spot[] {
  if (cells.length < 12) return cells;
  const own = new Set(cells.map((c) => `${c.x},${c.y}`));
  const keep = new Map<string, Spot>();
  const three = [0, 1, 2].flatMap((dy) => [0, 1, 2].map((dx) => [dx, dy]));
  for (const { x, y } of cells) {
    const patch = three.map(([dx, dy]) => ({ x: x + dx, y: y + dy }));
    if (patch.every((c) => own.has(`${c.x},${c.y}`))) for (const c of patch) keep.set(`${c.x},${c.y}`, c);
  }
  if (keep.size >= cells.length * 0.75) return [...keep.values()];
  if (cells.length > 80) return cells;
  const xs = cells.map((c) => c.x);
  const ys = cells.map((c) => c.y);
  const [w, h] = [Math.max(...xs) - Math.min(...xs) + 1, Math.max(...ys) - Math.min(...ys) + 1];
  const scale = Math.sqrt(cells.length / (w * h));
  const [rw, rh] = [Math.max(3, Math.round(w * scale)), Math.max(3, Math.round(h * scale))];
  const x0 = Math.round(xs.reduce((n, v) => n + v, 0) / xs.length - (rw - 1) / 2);
  const y0 = Math.round(ys.reduce((n, v) => n + v, 0) / ys.length - (rh - 1) / 2);
  const box: Spot[] = [];
  for (let y = y0; y < y0 + rh; y++) for (let x = x0; x < x0 + rw; x++) if (isFree(x, y)) box.push({ x, y });
  return box.length >= rw * rh * 0.8 ? box : cells;
}

function place(block: Shape[], blockId: number) {
  const blocked = (x: number, y: number) =>
    inside(x, y) && (firm(grid[y][x]) || grid[y][x] === Terrain.Sea || lawn.has(`${x},${y}`) || occupied.has(`${x},${y}`));
  const roomy = isRoomy(block);
  let best = { cost: Infinity, cells: [] as Cell[] };
  // Align it to the grid and, if it lands on a street or another house, nudge it.
  for (const angle of [tilt(block), 0]) {
    const cells = rasterize(block, angle);
    for (let dy = -REACH; dy <= REACH; dy++)
      for (let dx = -REACH; dx <= REACH; dx++) {
        let cost = (Math.abs(dx) + Math.abs(dy)) * 0.6 + (angle ? 0 : cells.length * 0.15);
        for (const c of cells) {
          if (blocked(c.x + dx, c.y + dy)) cost += 3;
          else if (roomy && SIDES.some(([sx, sy]) => blocked(c.x + dx + sx, c.y + dy + sy))) cost += 1; // leaves a gap
          else if (occupied.has(`${c.x + dx + 1},${c.y + dy}`) || occupied.has(`${c.x + dx - 1},${c.y + dy}`)) cost += 0.3;
        }
        if (cost < best.cost) best = { cost, cells: cells.map((c) => ({ ...c, x: c.x + dx, y: c.y + dy })) };
      }
  }
  const free = best.cells.filter((c) => inside(c.x, c.y) && !blocked(c.x, c.y));
  for (const shape of block) {
    const own = free.filter((c) => c.shape === shape);
    if (own.length < 4) continue;
    const others = new Set(free.filter((c) => c.shape !== shape).map((c) => `${c.x},${c.y}`));
    const cells = tidy(own, (x, y) => inside(x, y) && !blocked(x, y) && !others.has(`${x},${y}`));
    const x0 = Math.min(...cells.map((c) => c.x));
    const y0 = Math.min(...cells.map((c) => c.y));
    const w = Math.max(...cells.map((c) => c.x)) - x0 + 1;
    const h = Math.max(...cells.map((c) => c.y)) - y0 + 1;
    const rows = Array.from({ length: h }, () => Array<string>(w).fill(' '));
    for (const c of cells) {
      rows[c.y - y0][c.x - x0] = '#';
      occupied.set(`${c.x},${c.y}`, blockId);
    }
    buildings.push({ id: shape.id, kind: config.drawn[shape.id] ?? kindOf(shape.tags, cells.length), roof: ortho.roofs[shape.id] ?? 'tile', x: x0, y: y0, rows: rows.map((r) => r.join('')) });
  }
}

// Pinned buildings go first, so the rest make room for them, with a pavement on the south and east sides if they have one.
for (const pin of config.pinned) {
  const at = blocks.findIndex((b) => b.some((s) => s.id === pin.id));
  if (at < 0) throw new Error(`Pinned building ${pin.id} is not in the OSM data`);
  const [shape] = blocks.splice(at, 1)[0];
  const [px, py] = project(pin.lat, pin.lon).map(Math.floor);
  const [x0, y0] = [px - pin.wide, py - pin.high];
  eachCell({ x0, y0, x1: px + 2, y1: py + 2 }, (x, y) => {
    if (x < px && y < py) occupied.set(`${x},${y}`, -1);
    else if (pin.pavement && (natural.has(grid[y][x]) || grid[y][x] === Terrain.Wall)) grid[y][x] = Terrain.Paved;
  });
  const rows = Array<string>(pin.high).fill('#'.repeat(pin.wide));
  buildings.push({ id: pin.id, kind: pin.kind ?? kindOf(shape.tags, pin.wide * pin.high), roof: ortho.roofs[pin.id] ?? 'tile', x: x0, y: y0, rows });
}

/** Runs over the tiles of a rectangle set in the configuration. */
function eachTileOf(r: { lat: number; lon: number; wide: number; high: number }, run: (x: number, y: number, dx: number, dy: number) => void) {
  const [x0, y0] = project(r.lat, r.lon).map(Math.floor);
  eachCell({ x0, y0, x1: x0 + r.wide, y1: y0 + r.high }, (x, y) => run(x, y, x - x0, y - y0));
}
for (const terrace of config.terraces)
  eachTileOf(terrace, (x, y) => {
    if (!isStreet(grid[y][x]) && !occupied.has(`${x},${y}`)) grid[y][x] = Terrain.Square;
  });

for (const { lat, lon, across, deep } of config.headlands) {
  const [hx, hy] = project(lat, lon);
  const over = (x: number, y: number) => ((x + 0.5 - hx) / across) ** 2 + ((y + 0.5 - hy) / deep) ** 2 < 1;
  eachCell({ x0: Math.floor(hx - across) - 2, y0: Math.floor(hy - deep) - 2, x1: Math.ceil(hx + across) + 2, y1: Math.ceil(hy + deep) + 2 }, (x, y) => {
    if (over(x, y) && (isSand(grid[y][x]) || [Terrain.Rock, Terrain.Boulder].some((t) => grid[y][x] === t))) grid[y][x] = Terrain.Grass;
    if (!isSand(grid[y][x])) return;
    if ([-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => over(x + dx, y + dy)))) grid[y][x] = Terrain.Rock;
  });
}

for (const [code, x0, y0, wide, high] of config.patches)
  eachCell({ x0, y0, x1: x0 + wide, y1: y0 + high }, (x, y) => {
    grid[y][x] = code as Terrain;
    if (code === 'w' || code === '#') occupied.set(`${x},${y}`, -1);
  });

// The round corners of that mouth (drawn pixel by pixel), tile by tile for walking
eachCell({ x0: 170, y0: 394, x1: 180, y1: 413 }, (x, y) => {
  const at = bendAt(x * 16 + 8, y * 16 + 8);
  if (!at || grid[y][x] === Terrain.Island) return;
  const wall = at.away > BEND.wallIn - 6 && at.away < BEND.wallOut + 6;
  grid[y][x] = wall ? (at.south ? Terrain.Wall : Terrain.GardenWall) : at.away > BEND.kerb + 6 ? Terrain.Asphalt : at.away > BEND.wallOut ? Terrain.Pavement : Terrain.Grass;
  if (wall) occupied.set(`${x},${y}`, -1);
});

for (const { kind, lat, lon, wide, high, pavement = 0 } of config.added) {
  const [x0, y0] = project(lat, lon).map(Math.floor);
  eachCell({ x0, y0, x1: x0 + wide, y1: y0 + high }, (x, y) => {
    occupied.set(`${x},${y}`, -1);
    if (['table', 'parasol', 'northgoal', 'southgoal', 'playground', 'springer', 'bench', 'awning', 'westwall', 'eastwall', 'dinghy', 'harbourhouse', 'boatrack', 'bluerack', 'davit', 'bollard', 'buoy', 'keep', 'portal', 'sidewall', 'planter', 'parked', 'whitecar', 'gravelcar', 'recycling', 'islet', 'greybins', 'pole', 'gardenvan', 'lamp', 'wicket', 'noentry'].includes(kind) || (kind === 'talltree' && grid[y][x] === Terrain.Asphalt)) return; // stands on what is there
    if (kind !== 'hoguera' && isStreet(grid[y][x])) throw new Error(`The ${kind} at ${x0},${y0} covers a street`);
    grid[y][x] = Terrain.Grass;
  });
  eachCell({ x0, y0: y0 + high, x1: x0 + wide, y1: y0 + high + pavement }, (x, y) => {
    if (natural.has(grid[y][x])) grid[y][x] = Terrain.Square;
  });
  buildings.push({ id: 0, kind, roof: 'slate', x: x0, y: y0, rows: Array<string>(high).fill('#'.repeat(wide)) });
}

const size = (b: Shape[]) => rasterize(b, 0).length;
blocks
  .map((b) => ({ b, n: size(b) }))
  .sort((a, b) => b.n - a.n)
  .forEach(({ b }, i) => place(b, i));
buildings.sort((a, b) => a.y - b.y || a.x - b.x);

// The houses of El Bosque have their own drawing, on a rectangle: if there is room, their notches are filled in.
const chalets = buildings.filter((b) => b.kind === 'house' && ways.get(b.id)?.tags?.['addr:street'] === config.roomy.street && b.rows.length >= 6);
for (const b of chalets) {
  const wide = Math.max(...b.rows.map((row) => row.length));
  const notches = b.rows.flatMap((row, dy) => [...row.padEnd(wide)].flatMap((cell, dx) => (cell === ' ' ? [{ x: b.x + dx, y: b.y + dy }] : [])));
  if (wide < 5 || !notches.every(({ x, y }) => natural.has(grid[y][x]) && !occupied.has(`${x},${y}`))) continue;
  for (const { x, y } of notches) occupied.set(`${x},${y}`, -1);
  b.kind = 'chalet';
  b.rows = b.rows.map(() => '#'.repeat(wide));
}
// Two side by side share the roof
for (const b of chalets) {
  const other = chalets.find((o) => o.kind === 'chalet' && o.x === b.x + b.rows[0].length && o.y === b.y && o.rows.length === b.rows.length);
  if (b.kind === 'chalet' && !b.half && other && !other.half) [b.half, other.half] = ['left', 'right'];
}

// Rows of terraced houses: they become rectangular, and those that really run from north to south are turned, in two rows.
const LANE = 2;
for (const id of config.terraced) {
  const b = buildings.find((o) => o.id === id);
  if (!b) throw new Error(`The terraced houses ${id} are not on the map`);
  const block = occupied.get(`${b.x + b.rows[0].indexOf('#')},${b.y}`)!;
  const own = new Set(b.rows.flatMap((row, dy) => [...row].flatMap((c, dx) => (c === '#' ? [`${b.x + dx},${b.y + dy}`] : []))));
  const free = (x: number, y: number) => own.has(`${x},${y}`) || (inside(x, y) && !occupied.has(`${x},${y}`) && !isStreet(grid[y][x]) && grid[y][x] !== Terrain.Pool);
  /** Largest rectangle of free tiles within those bounds. */
  const fit = (x0: number, y0: number, x1: number, y1: number) => {
    let best = { x: x0, y: y0, wide: 0, high: 0 };
    for (let top = y0; top < y1; top++) {
      const clear = Array.from({ length: x1 - x0 }, () => true);
      for (let y = top; y < y1; y++) {
        clear.forEach((ok, i) => (clear[i] = ok && free(x0 + i, y)));
        for (let i = 0, from = 0; i <= clear.length; i++) {
          if (i < clear.length && clear[i]) continue;
          const [wide, high] = [i - from, y - top + 1];
          if (wide * high > best.wide * best.high) best = { x: x0 + from, y: top, wide, high };
          from = i + 1;
        }
      }
    }
    return best;
  };
  const [x0, x1, y1] = [b.x, b.x + b.rows[0].length, b.y + b.rows.length];
  const y0 = Math.min(b.y, y1 - 6);
  const half = Math.floor((y1 - y0 - LANE) / 2);
  const rows = y1 - y0 >= 15 ? [fit(x0, y0, x1, y0 + half), fit(x0, y1 - half, x1, y1)] : [fit(x0, y0, x1, y1)];
  if (rows.some((o) => o.wide < 4 || o.high < 4)) {
    console.warn(`The terraced houses ${id} do not fit`);
    continue;
  }
  for (const cell of own) occupied.delete(cell);
  const drawn = rows.map(({ x, y, wide, high }): Building => {
    eachCell({ x0: x, y0: y, x1: x + wide, y1: y + high }, (cx, cy) => {
      occupied.set(`${cx},${cy}`, block);
      grid[cy][cx] = Terrain.Grass;
    });
    return { ...b, kind: 'terraced', x, y, rows: Array<string>(high).fill('#'.repeat(wide)) };
  });
  buildings.splice(buildings.indexOf(b), 1, ...drawn);
}

// If there is a square in front of a church, it reaches the door along its full width.
for (const b of buildings.filter((o) => o.kind === 'church')) {
  const columns = [...b.rows.at(-1)!].flatMap((cell, dx) => (cell === '#' ? [b.x + dx] : []));
  const top = b.y + b.rows.length;
  let depth = 0;
  while (depth < 8 && !columns.some((x) => grid[top + depth]?.[x] === Terrain.Square)) depth++;
  if (depth === 8) continue;
  for (let y = top; y <= top + depth; y++)
    for (const x of columns)
      if (grid[y]?.[x] === Terrain.Grass && !occupied.has(`${x},${y}`)) grid[y][x] = Terrain.Square;
}

// Paving on the north and west of a building, up to the streets around it.
for (const id of config.aprons) {
  const b = buildings.find((o) => o.id === id);
  if (!b) throw new Error(`The building ${id}, with paving around it, is not on the map`);
  const [right, bottom] = [b.x + b.rows[0].length, b.y + b.rows.length];
  const open = (x: number, y: number) =>
    inside(x, y) && x < right && y < bottom && !occupied.has(`${x},${y}`) && (natural.has(grid[y][x]) || grid[y][x] === Terrain.Wall);
  const pending: Pt[] = b.rows.map((row, dy): Pt => [b.x + row.indexOf('#') - 1, b.y + dy]);
  for (let dx = 0; dx < b.rows[0].length; dx++) pending.push([b.x + dx, b.y + b.rows.findIndex((row) => row[dx] === '#') - 1]);
  while (pending.length) {
    const [x, y] = pending.pop()!;
    if (!open(x, y)) continue;
    grid[y][x] = Terrain.Square;
    for (const [dx, dy] of SIDES) pending.push([x + dx, y + dy]);
  }
  // Also under its own outline on that side, because its drawing cuts the corners of the steps
  for (let depth = 0; depth < 2; depth++) {
    const rim = b.rows.flatMap((row, dy) => [...row].flatMap((c, dx): Pt[] => (c === '#' ? [[b.x + dx, b.y + dy]] : [])))
      .filter(([x, y]) => grid[y][x - 1] === Terrain.Square || grid[y - 1][x] === Terrain.Square);
    for (const [x, y] of rim) grid[y][x] = Terrain.Square;
  }
}

// The church square is paved from the street on one side to the church and convent on the other.
const beforePaving = grid.map((r) => [...r]);
const monumental = new Set(
  buildings
    .filter((b) => b.kind === 'church' || b.kind === 'convent')
    .flatMap((b) => b.rows.flatMap((row, dy) => [...row].flatMap((c, dx) => (c === '#' ? [`${b.x + dx},${b.y + dy}`] : [])))),
);
const churchSquare = new Set<string>();
eachCell({ x0: 0, y0: 0, x1: width, y1: height }, (x, y) => {
  if (grid[y][x] === Terrain.Square && SIDES.some(([dx, dy]) => monumental.has(`${x + dx},${y + dy}`))) churchSquare.add(`${x},${y}`);
});
for (const key of churchSquare) {
  const [x, y] = key.split(',').map(Number);
  for (const [dx, dy] of SIDES) if (grid[y + dy]?.[x + dx] === Terrain.Square) churchSquare.add(`${x + dx},${y + dy}`);
}
for (const key of churchSquare) {
  const [x, y] = key.split(',').map(Number);
  for (const dx of [-1, 1]) {
    let gap = 1;
    while (gap <= 10 && natural.has(beforePaving[y][x + dx * gap]) && !occupied.has(`${x + dx * gap},${y}`)) gap++;
    const end = x + dx * gap;
    if (gap > 10 || !(monumental.has(`${end},${y}`) || isStreet(beforePaving[y][end] ?? ''))) continue;
    for (let i = 1; i < gap; i++) grid[y][x + dx * i] = Terrain.Square;
  }
}

// ---------- Garden paths ----------

/** From the doorstep to the nearest street, around houses and with as few corners as possible. */
function pathToStreet(start: Spot, others: Set<string>, wanted: (end: Spot) => boolean): Spot[] | null {
  const TURN = 6;
  const ELSEWHERE = 15; // houses prefer the cul-de-sac to a street that merely passes by
  const SHARE = 30; // each house has its own path, unless it is a long way round
  const steps = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  type Node = Spot & { cost: number; dir: number; from: Node | null };
  const open: Node[] = [{ ...start, cost: 0, dir: 0, from: null }];
  const done = new Set<string>();
  while (open.length) {
    let best = 0;
    for (let i = 1; i < open.length; i++) if (open[i].cost < open[best].cost) best = i;
    const node = open.splice(best, 1)[0];
    const key = `${node.x},${node.y},${node.dir}`;
    if (done.has(key)) continue;
    done.add(key);
    if (isStreet(grid[node.y][node.x])) {
      const path: Spot[] = [];
      for (let n: Node | null = node; n; n = n.from) path.push({ x: n.x, y: n.y });
      return path;
    }
    if (node.cost > 90) return null;
    steps.forEach(([dx, dy], dir) => {
      const [x, y] = [node.x + dx, node.y + dy];
      if (!inside(x, y) || occupied.has(`${x},${y}`)) return;
      if (!isStreet(grid[y][x]) && !natural.has(grid[y][x])) return;
      const share = others.has(`${x},${y}`) ? SHARE : SIDES.some(([sx, sy]) => others.has(`${x + sx},${y + sy}`)) ? 3 : 0;
      const away = isStreet(grid[y][x]) && !wanted({ x, y }) ? ELSEWHERE : 0;
      open.push({ x, y, dir, from: node, cost: node.cost + 1 + share + away + (dir === node.dir ? 0 : TURN) });
    });
  }
  return null;
}
// Only for houses around a cul-de-sac, as seen in the aerial photo.
for (const island of islands) {
  const near = buildings
    .filter((b) => ['house', 'chalet', 'terraced'].includes(b.kind))
    .map((b) => ({ x: doorOf(b).x, y: doorOf(b).y + 1 }))
    .filter((d) => inside(d.x, d.y) && natural.has(grid[d.y][d.x]) && !occupied.has(`${d.x},${d.y}`))
    .map((door) => ({ door, away: Math.hypot(door.x - island.x, door.y - island.y) }))
    .filter((d) => d.away < 42)
    // Those on the side the street comes from have it at the door already.
    .filter(({ door }) => (door.x - island.x) * island.toward.x + (door.y - island.y) * island.toward.y < island.bulb.road)
    .sort((a, b) => a.away - b.away);
  const own = new Set<string>();
  for (const { door } of near) {
    const wanted = (end: Spot) => Math.hypot(end.x - island.x, end.y - island.y) <= 14 || own.has(`${end.x},${end.y}`);
    const path = pathToStreet(door, own, wanted);
    if (!path || !wanted(path[0])) continue;
    const rest = path.slice(1);
    for (const p of rest) {
      grid[p.y][p.x] = Terrain.Paved;
      own.add(`${p.x},${p.y}`);
    }
  }
}

// ---------- Pavements ----------

const AROUND = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => [dx, dy]));
const paved: Pt[] = [];
eachCell({ x0: 1, y0: 1, x1: width - 1, y1: height - 1 }, (x, y) => {
  const free = natural.has(grid[y][x]) && !occupied.has(`${x},${y}`);
  // Where another street joins lengthwise, the roadway is one tile wider than its own
  const ours = [1, 2].some((far) => AROUND.some(([dx, dy]) => avenue.has(`${x + dx * far},${y + dy * far}`)));
  if (free && ours && AROUND.some(([dx, dy]) => grid[y + dy][x + dx] === Terrain.Asphalt)) paved.push([x, y]);
});
for (const [x, y] of paved) grid[y][x] = Terrain.Pavement;
// Street lamps just behind them
const lamps: Pt[] = config.added.filter((a) => a.kind === 'lamp').map((a) => project(a.lat, a.lon).map(Math.floor) as Pt);
function lampAt(x: number, y: number, apart: number) {
  const free = natural.has(grid[y]?.[x]) && !occupied.has(`${x},${y}`) && !occupied.has(`${x},${y - 1}`);
  if (!free || lamps.some(([ox, oy]) => Math.hypot(ox - x, oy - y) < apart)) return;
  lamps.push([x, y]);
  occupied.set(`${x},${y}`, -1);
  grid[y][x] = Terrain.Grass;
  buildings.push({ id: 0, kind: 'lamp', roof: 'slate', x, y, rows: ['#'] });
}
const BESIDE = [[1, 0], [-1, 0], [0, 1], [0, -1]];
for (const [x, y] of paved) for (const [dx, dy] of BESIDE) lampAt(x + dx, y + dy, 16);

// ---------- Garden walls ----------

// Along the streets of El Bosque, wherever there is a chalet near, with a way in to each door that faces the street.
const NEAR_WALL = 9;
const gardens = buildings.filter((b) => b.kind === 'chalet');
const besideStreet = (x: number, y: number) => [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => grid[y + dy]?.[x + dx] === Terrain.Asphalt));
/** Open country begins where the street turns off the grid. */
const leaving = (x: number, y: number) =>
  bends.some(({ by }) => by.slice(1).some((to, i) => distToSegment(x, y, by[i], to) < 5));
const walled: Pt[] = [];
for (let y = 1; y < height - 1; y++)
  for (let x = 1; x < width - 1; x++) {
    if (!natural.has(grid[y][x]) || occupied.has(`${x},${y}`) || !besideStreet(x, y)) continue;
    const near = gardens.some((b) => x >= b.x - NEAR_WALL && x < b.x + b.rows[0].length + NEAR_WALL && y >= b.y - NEAR_WALL && y < b.y + b.rows.length + NEAR_WALL);
    // Not where there is a wall already
    const other = [-2, -1, 0, 1, 2].some((dy) => [-2, -1, 0, 1, 2].some((dx) => grid[y + dy]?.[x + dx] === Terrain.Wall));
    if (near && !other && !leaving(x, y) && !lawn.has(`${x},${y}`)) walled.push([x, y]);
  }
for (const [x, y] of walled) grid[y][x] = Terrain.GardenWall;
for (const b of gardens) {
  const door = doorOf(b);
  let y = door.y + 1;
  while (natural.has(grid[y]?.[door.x]) && !occupied.has(`${door.x},${y}`)) y++;
  if (grid[y]?.[door.x] !== Terrain.GardenWall || !isStreet(grid[y + 1][door.x])) continue;
  for (let py = door.y + 1; py <= y; py++) grid[py][door.x] = Terrain.Paved;
  // For the car, if it fits before the next one
  if ([1, 2, 3, 4].every((d) => grid[y][door.x + d] === Terrain.GardenWall)) for (const d of [2, 3]) grid[y][door.x + d] = Terrain.Gate;
}

// A pillar on its own is no wall
for (const [x, y] of walled)
  if (grid[y][x] === Terrain.GardenWall && !BESIDE.some(([dx, dy]) => [Terrain.GardenWall, Terrain.Gate].some((t) => grid[y + dy][x + dx] === t))) grid[y][x] = Terrain.Grass;

// The other streets with houses have lamps too, farther apart
eachCell({ x0: 2, y0: 2, x1: width - 2, y1: height - 2 }, (x, y) => {
  const beside = BESIDE.some(([dx, dy]) => grid[y + dy][x + dx] === Terrain.Asphalt || (grid[y + dy][x + dx] === Terrain.GardenWall && grid[y + dy * 2][x + dx * 2] === Terrain.Asphalt));
  const inhabited = beside && buildings.some((b) => ['house', 'chalet', 'terraced', 'rotonda'].includes(b.kind) && Math.hypot(b.x + b.rows[0].length / 2 - x, b.y + b.rows.length / 2 - y) < 16);
  if (inhabited) lampAt(x, y, 22);
});

// ---------- Street furniture ----------

const besideRoad = (x: number, y: number) => BESIDE.some(([dx, dy]) => grid[y + dy]?.[x + dx] === Terrain.Asphalt || grid[y + dy]?.[x + dx] === Terrain.Pavement);
const openGround = (x: number, y: number) => natural.has(grid[y]?.[x]) && !occupied.has(`${x},${y}`) && !lawn.has(`${x},${y}`);
for (const { kind, lat, lon } of config.furniture) {
  const real = project(lat, lon);
  const [wx, wy] = drag(real).map((d, i) => d + real[i]);
  const wide = kind === 'bins' || kind === 'seat' ? 2 : 1;
  let best: Pt | null = null;
  eachCell({ x0: Math.floor(wx) - 14, y0: Math.floor(wy) - 14, x1: Math.floor(wx) + 15, y1: Math.floor(wy) + 15 }, (x, y) => {
    for (let dx = 0; dx < wide; dx++) if (!openGround(x + dx, y) || !openGround(x + dx, y - 1)) return;
    if (!besideRoad(x, y) && !besideRoad(x + wide - 1, y)) return;
    if (!best || Math.hypot(x - wx, y - wy) < Math.hypot(best[0] - wx, best[1] - wy)) best = [x, y];
  });
  if (!best) throw new Error(`No room for the ${kind} at ${lat}, ${lon}`);
  const [x, y] = best as Pt;
  for (let dx = 0; dx < wide; dx++) {
    occupied.set(`${x + dx},${y}`, -1);
    grid[y][x + dx] = kind === 'bins' ? Terrain.Concrete : Terrain.Grass;
  }
  buildings.push({ id: 0, kind, roof: 'slate', x, y, rows: ['#'.repeat(wide)] });
}

// Wooden poles with the cables of the old streets. Those of El Bosque and the square of the convent run underground.
const POLES = { apart: 20, toHouse: 18, buried: 26 };
const poles: Pt[] = [];
const centre = (b: (typeof buildings)[number]): Pt => [b.x + b.rows[0].length / 2, b.y + b.rows.length / 2];
const old = buildings.filter((b) => ['house', 'terraced', 'market', 'hotel'].includes(b.kind)).map(centre);
const buried = buildings.filter((b) => ['chalet', 'convent', 'rotonda', 'church'].includes(b.kind)).map(centre);
eachCell({ x0: 2, y0: 4, x1: width - 2, y1: height - 2 }, (x, y) => {
  if (!openGround(x, y) || !openGround(x, y - 1) || !besideRoad(x, y)) return;
  const within = (list: Pt[], far: number) => list.some(([ox, oy]) => Math.hypot(ox - x, oy - y) < far);
  if (within(poles, POLES.apart) || within(lamps, 4) || within(buried, POLES.buried) || !within(old, POLES.toHouse)) return;
  poles.push([x, y]);
  occupied.set(`${x},${y}`, -1);
  grid[y][x] = Terrain.Grass;
  buildings.push({ id: 0, kind: 'pole', roof: 'slate', x, y, rows: ['#'] });
});

// ---------- Ways up to the houses ----------

/** From each front door to the closest street, with as few turns as possible, through the wall of the estate if there is one. */
const WAY = { longest: 22, turn: 2, wall: 9 };
for (const b of buildings) {
  if (!['house', 'terraced'].includes(b.kind)) continue;
  const door = doorOf(b);
  const start: Pt = [door.x, door.y + 1];
  if (!openGround(...start)) continue;
  type Step = { x: number; y: number; dx: number; dy: number; cost: number; from: Step | null };
  const best = new Map<string, number>();
  const queue: Step[] = [{ x: start[0], y: start[1], dx: 0, dy: 1, cost: 0, from: null }];
  let end: Step | null = null;
  while (queue.length && !end) {
    queue.sort((a, z) => a.cost - z.cost);
    const at = queue.shift()!;
    if (isStreet(grid[at.y + at.dy]?.[at.x + at.dx] ?? '') && grid[at.y][at.x] !== Terrain.Wall) {
      end = at;
      break;
    }
    for (const [dx, dy] of BESIDE) {
      const [x, y] = [at.x + dx, at.y + dy];
      const turned = dx !== at.dx || dy !== at.dy;
      const wall = grid[y]?.[x] === Terrain.Wall && !turned;
      const ahead = isStreet(grid[y]?.[x] ?? '');
      if (!ahead && !wall && !openGround(x, y)) continue;
      if (wall && grid[at.y][at.x] === Terrain.Wall) continue;
      if (turned && grid[at.y][at.x] === Terrain.Wall) continue;
      const cost = at.cost + (ahead ? 0 : 1) + (turned ? WAY.turn : 0) + (wall ? WAY.wall : 0);
      const [cx, cy] = ahead ? [at.x, at.y] : [x, y];
      const key = `${cx},${cy},${dx},${dy}`;
      if (cost > WAY.longest || (best.get(key) ?? Infinity) <= cost) continue;
      best.set(key, cost);
      queue.push({ x: cx, y: cy, dx, dy, cost, from: ahead ? at.from : at });
    }
  }
  const ground = hash(b.id, 77) < 0.35 ? Terrain.Concrete : Terrain.Paved;
  for (let s = end; s; s = s.from) grid[s.y][s.x] = ground;
  if (end) grid[start[1]][start[0]] = ground;
  // And a strip of it along the front
  const row = b.rows[b.rows.length - 1];
  for (const side of [-1, 1])
    for (let x = door.x; row[x - b.x] === '#' && (x === door.x || openGround(x, door.y + 1)); x += side) if (openGround(x, door.y + 1)) grid[door.y + 1][x] = ground;
}

// ---------- Gardens ----------

// A hedge between each two neighbours of El Bosque, and behind many of the walls in front
const hedgeAt = (x: number, y: number) => {
  if (openGround(x, y) && !BESIDE.some(([dx, dy]) => isStreet(grid[y + dy]?.[x + dx] ?? ''))) grid[y][x] = Terrain.Hedge;
};
for (const b of gardens) {
  const right = b.x + b.rows[0].length;
  const bottom = b.y + b.rows.length;
  const next = gardens.filter((o) => o.x > right && o.x - right <= 9 && Math.abs(o.y + o.rows.length - bottom) <= 5).sort((a, z) => a.x - z.x)[0];
  if (next && next.x - right >= 2) for (let y = Math.max(b.y, next.y) + 2; y < Math.max(bottom, next.y + next.rows.length) + 5; y++) hedgeAt((right + next.x) >> 1, y);
}
for (const [x, y] of walled) if (grid[y][x] === Terrain.GardenWall && hash(x >> 3, y >> 2) < 0.55) for (const [dx, dy] of BESIDE) hedgeAt(x + dx, y + dy);

// The stone walls of Llagu de Mesto, with their pavement in front and a hedge behind some stretches
for (const { side, ...at } of config.stoneWalls) {
  eachTileOf({ ...at, high: 1 }, (x, y, dx) => {
    const covered = buildings.some((b) => b.kind !== 'lamp' && x >= b.x && x < b.x + b.rows[0].length && y - side >= b.y && y - side < b.y + b.rows.length);
    if (!covered && (natural.has(grid[y - side][x]) || grid[y - side][x] === Terrain.Pool)) grid[y - side][x] = Terrain.Pavement;
    const way = dx % 13 === 9;
    if (isStreet(grid[y][x]) || (occupied.has(`${x},${y}`) && grid[y][x] !== Terrain.Wall)) return;
    grid[y][x] = way ? Terrain.Paved : Terrain.StoneWall;
    if (!way && hash(x >> 2, y) < 0.5) hedgeAt(x, y + side);
  });
}

// Walls along other streets. They only stand on open ground, so paths, steps and doors stay as ways in.
for (const { x, y, long, down, street, wall, pavement, replaces } of config.kerbs) {
  const at = (i: number, out: number): Pt => (down ? [x + out * street, y + i] : [x + i, y + out * street]);
  const way = ([u, v]: Pt) => grid[v]?.[u] === Terrain.Paved || grid[v]?.[u] === Terrain.Path;
  // `replaces` takes the place of a pavement that is not there, and stays open where a way arrives
  const free = ([u, v]: Pt) => (natural.has(grid[v]?.[u]) || (replaces && grid[v]?.[u] === Terrain.Pavement && !way([u - (down ? street : 0), v - (down ? 0 : street)]))) && !occupied.has(`${u},${v}`);
  // Open in front of whatever stands right behind
  const front = (i: number) => wall !== undefined && wall !== 'HedgeWall' && [1, 2, 3, 4].some((far) => (occupied.get(`${at(i, -far)}`) ?? 0) > 0);
  const stands = Array.from({ length: long }, (_, i) => free(at(i, wall ? 0 : 1)) && !front(i));
  for (let i = 0; i < long; i++) {
    // A single tile on its own, between two ways, is only a stump
    const stump = stands[i] && !stands[i - 1] && !stands[i + 1];
    if (stump) continue;
    if (pavement !== false && free(at(i, 1))) grid[at(i, 1)[1]][at(i, 1)[0]] = Terrain.Pavement;
    if (!wall || !free(at(i, 0))) continue;
    const [u, v] = at(i, 0);
    // And a way through now and then
    grid[v][u] = front(i) ? Terrain.Pavement : i % 11 === 7 ? Terrain.Paved : Terrain[wall];
  }
}

for (const { from, to, x, wide, west, east } of config.laneWalls) {
  for (let y = from; y < to; y++) {
    const road = Array.from({ length: wide }, (_, i) => x + i).filter((u) => grid[y][u] === Terrain.Asphalt);
    if (road.length === 0 || y % 11 === 7) continue;
    // Two tiles a row, so that the wall holds together going down the diagonal
    for (const [u, out, wall] of [[road[0] - 1, -1, west], [road[road.length - 1] + 1, 1, east]] as const) {
      for (const at of [u, u + out]) if (natural.has(grid[y][at]) && !occupied.has(`${at},${y}`)) grid[y][at] = Terrain[wall];
    }
  }
}

// ---------- Promenade over the beach ----------

for (const verge of config.verges)
  eachTileOf(verge, (x, y, dx) => {
    grid[y][x] = dx % verge.every === 0 ? Terrain.Square : Terrain.Grass;
    lawn.add(`${x},${y}`);
  });
const stairs = new Set<string>();
for (const flight of config.stairs) {
  eachTileOf(flight, (x, y, dx, dy) => {
    grid[y][x] = flight.across ? Terrain.SideSteps : Terrain.Steps;
    stairs.add(`${x},${y}`);
    if (dy < flight.high - 1) return;
    for (let i = 1; i <= flight.landing; i++) for (const lx of dx ? [x] : [x - 1, x]) grid[y + i][lx] = Terrain.Square;
  });
}
const sideSteps = (x: number, y: number) => grid[y]?.[x] === Terrain.SideSteps;
const beforeRailings = grid.map((r) => [...r]);
for (const area of config.railed)
  eachTileOf(area, (x, y) => {
    if (!isSand(grid[y][x]) && !natural.has(grid[y][x])) return;
    const square = [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => beforeRailings[y + dy]?.[x + dx] === Terrain.Square));
    if (square || stairs.has(`${x - 1},${y}`) || stairs.has(`${x + 1},${y}`) || sideSteps(x, y - 1) || sideSteps(x, y + 1)) grid[y][x] = Terrain.Railing;
  });

// ---------- Trees and bushes ----------

// What the aerial photo shows shifts along with the streets and is planted wherever it fits.
const planted = new Map<string, string>();
const rocks = new Set<string>();
const [offX, offY] = project(ortho.bounds.north, ortho.bounds.west);
ortho.vegetation.forEach((row, j) =>
  [...row].forEach((plant, i) => {
    if (plant === '.') return;
    const p: Pt = [offX + ((i + 0.5) * ortho.metersPerCell) / metersPerTile, offY + ((j + 0.5) * ortho.metersPerCell) / metersPerTile];
    if (!inside(Math.round(p[0]), Math.round(p[1]))) return;
    const [dx, dy] = drag(p);
    const key = `${Math.floor(p[0] + dx)},${Math.floor(p[1] + dy)}`;
    if (plant === 'r') rocks.add(key);
    else if (planted.get(key) !== 'T') planted.set(key, plant);
  }),
);
for (const [from, to] of config.hedges) {
  const [a, b] = [from, to].map(([lat, lon]) => project(lat, lon).map(Math.floor));
  for (let y = Math.min(a[1], b[1]); y <= Math.max(a[1], b[1]); y++)
    for (let x = Math.min(a[0], b[0]); x <= Math.max(a[0], b[0]); x++) planted.set(`${x},${y}`, 'h');
}
const bare = grid.map((r) => [...r]);
const plantable = (x: number, y: number) => inside(x, y) && natural.has(bare[y][x]) && !occupied.has(`${x},${y}`) && !lawn.has(`${x},${y}`);
/** On the cliffs, the wind only allows scrub. */
const CLIFF = new Set<string>([Terrain.Sea, Terrain.WetSand, Terrain.Rock]);
function nearCliff(x: number, y: number): boolean {
  for (let dy = -14; dy <= 14; dy++)
    for (let dx = -14; dx <= 14; dx++) if (dx * dx + dy * dy <= 196 && CLIFF.has(bare[y + dy]?.[x + dx])) return true;
  return false;
}
// Loose rocks on the beach, keeping the ways down from the street clear.
for (const key of rocks) {
  const [x, y] = key.split(',').map(Number);
  if (!inside(x, y) || !isSand(grid[y][x]) || raked.has(key)) continue;
  let access = false;
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) access ||= isStreet(grid[y + dy]?.[x + dx] ?? '');
  if (!access) grid[y][x] = Terrain.Boulder;
}
// A tree takes a 2×2 block; if it does not fit, a small one is left.
for (let y = 0; y < height; y += 2)
  for (let x = 0; x < width; x += 2) {
    const block: Pt[] = [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]];
    const free = block.filter(([cx, cy]) => plantable(cx, cy));
    if (!free.length) continue;
    const trees = block.filter((c) => planted.get(c.join()) === 'T').length;
    if (trees >= 2 && !nearCliff(x, y)) {
      for (const [cx, cy] of free.length === 4 ? free : free.slice(0, 1)) grid[cy][cx] = Terrain.Wood;
    } else
      for (const [cx, cy] of free)
        if (planted.has(`${cx},${cy}`) && grid[cy][cx] !== Terrain.Wood) grid[cy][cx] = Terrain.Scrub;
  }
for (const [key, plant] of planted) {
  const [x, y] = key.split(',').map(Number);
  if (plant === 'h' && plantable(x, y)) grid[y][x] = Terrain.Hedge;
}

// ---------- The houses around the teardrop ----------

// Each one at its real angle, facing the bulb, with its ways, hedges and trees
const teardropGardens: Gardens = { ways: [], bushes: [], trees: [] };
{
  const { origin, shift, houses, walks, drives: wide, hedges, redHedges, trees, plots } = config.teardrop;
  const at = ([u, v]: number[]): Pt => [origin[0] + u / 20, origin[1] + v / 20];
  const within = (ring: Pt[], x: number, y: number) =>
    ring.reduce((odd, a, i) => {
      const c = ring[(i + 1) % ring.length];
      return a[1] > y !== c[1] > y && x < ((c[0] - a[0]) * (y - a[1])) / (c[1] - a[1]) + a[0] ? !odd : odd;
    }, false);
  const bulb = islands[0].bulb;
  const fromBulb = (x: number, y: number) => Math.hypot(x - bulb.x, y - bulb.y);
  const ids = new Set<number>(houses.flat());
  for (let i = buildings.length - 1; i >= 0; i--) {
    const old = buildings[i];
    if (!ids.has(old.id)) continue;
    eachCell({ x0: old.x, y0: old.y, x1: old.x + old.rows[0].length, y1: old.y + old.rows.length }, (x, y) => {
      if (old.rows[y - old.y][x - old.x] !== '#') return;
      occupied.delete(`${x},${y}`);
      grid[y][x] = Terrain.Grass;
    });
    buildings.splice(i, 1);
  }
  const area = plots.map(at);
  eachCell({ x0: origin[0], y0: origin[1], x1: origin[0] + 66, y1: origin[1] + 60 }, (x, y) => {
    const cleared = grid[y][x] === Terrain.Paved || grid[y][x] === Terrain.Hedge;
    if (cleared && within(area, x + 0.5, y + 0.5) && fromBulb(x + 0.5, y + 0.5) > 9.4) grid[y][x] = Terrain.Grass;
  });

  for (const [list, width] of [[walks, 0.9], [wide, 1.9]] as const) for (const way of list) teardropGardens.ways.push({ wide: width, points: way.map(at) });
  /** How far from the edge of the closest way. */
  const clear = (x: number, y: number) => Math.min(...teardropGardens.ways.flatMap((w) => w.points.slice(1).map((to, i) => distToSegment(x, y, w.points[i], to) - w.wide / 2)));

  for (const group of houses) {
    const shapesOf = group.map((id) => {
      const way = ways.get(id);
      if (!way?.nodes) throw new Error(`The house ${id} is not in OpenStreetMap`);
      return way.nodes.slice(1).map((n): Pt => [original.get(n)![0] + shift[0], original.get(n)![1] + shift[1]]);
    });
    // Shrunk around its point closest to the bulb, and moved
    const [near] = [...shapesOf.flat()].sort((a, z) => fromBulb(...a) - fromBulb(...z));
    const cellsAt = (north: number, east: number, size: number) => {
      const rings = shapesOf.map((r) => r.map(([x, y]): Pt => [near[0] + (x - near[0]) * size + east, near[1] + (y - near[1]) * size - north]));
      const xs = rings.flat().map((p) => p[0]);
      const ys = rings.flat().map((p) => p[1]);
      const cells: Pt[] = [];
      let taken = 0;
      eachCell({ x0: Math.floor(Math.min(...xs)), y0: Math.floor(Math.min(...ys)), x1: Math.ceil(Math.max(...xs)), y1: Math.ceil(Math.max(...ys)) }, (x, y) => {
        if (!rings.some((r) => within(r, x + 0.5, y + 0.5))) return;
        if (isStreet(grid[y][x]) || occupied.has(`${x},${y}`)) taken++;
        else cells.push([x, y]);
      });
      return { rings, cells, taken };
    };
    // Where the moved streets leave less room than there is, as little moved or shrunk as will fit
    const tries = [0, 0.5, 1, 1.5, 2, 2.5, 3].flatMap((north) => [0, 0.5, 1, 1.5, 2, 2.5, 3].flatMap((east) => [1, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7].map((size) => ({ north, east, size, cost: north + east + (1 - size) * 25 }))));
    const fit = tries.sort((a, z) => a.cost - z.cost).find((t) => !cellsAt(t.north, t.east, t.size).taken) ?? { north: 0, east: 0, size: 1 };
    const { rings, cells, taken } = cellsAt(fit.north, fit.east, fit.size);
    if (fit.north || fit.east || fit.size < 1 || taken) console.log(`house ${group[0]}: ${fit.north} north, ${fit.east} east, size ${fit.size}, ${taken} cells taken`);
    const x0 = Math.min(...cells.map((p) => p[0]));
    const y0 = Math.min(...cells.map((p) => p[1]));
    const wideness = Math.max(...cells.map((p) => p[0])) - x0 + 1;
    const rows = Array.from({ length: Math.max(...cells.map((p) => p[1])) - y0 + 1 }, (_, dy) =>
      Array.from({ length: wideness }, (_, dx) => (cells.some(([x, y]) => x === x0 + dx && y === y0 + dy) ? '#' : ' ')).join(''),
    );
    for (const [x, y] of cells) {
      occupied.set(`${x},${y}`, -1);
      grid[y][x] = Terrain.Grass;
    }
    const round = (v: number) => Math.round(v * 100) / 100;
    buildings.push({ id: group[0], kind: 'bulbhouse', roof: 'slate', x: x0, y: y0, rows, outlines: rings.map((r) => r.map(([x, y]): Pt => [round(x - x0), round(y - y0)])) });
  }
  buildings.sort((a, z) => a.y - z.y || a.x - z.x);

  const free = (x: number, y: number) => !occupied.has(`${x},${y}`) && natural.has(grid[y][x]);
  eachCell({ x0: origin[0], y0: origin[1], x1: origin[0] + 66, y1: origin[1] + 60 }, (x, y) => {
    const wall = y > bulb.y && grid[y][x] === Terrain.GardenWall && !occupied.has(`${x},${y}`);
    if ((free(x, y) || wall) && fromBulb(x + 0.5, y + 0.5) > 8 && clear(x + 0.5, y + 0.5) < 0.4) grid[y][x] = Terrain.Grass;
  });
  for (const [list, red] of [[hedges, 0], [redHedges, 1]] as const)
    for (const hedge of list.map((h) => h.map(at)))
      hedge.slice(1).forEach((to, i) => {
        const from = hedge[i];
        const n = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) * 4);
        for (let k = 0; k <= n; k++) {
          const [x, y] = [from[0] + ((to[0] - from[0]) * k) / n, from[1] + ((to[1] - from[1]) * k) / n];
          const [cx, cy] = [Math.floor(x), Math.floor(y)];
          if (fromBulb(x, y - 0.5) < 9.7 || clear(x, y) < 0.35 || !(free(cx, cy) || grid[cy][cx] === Terrain.HedgeFoot)) continue;
          teardropGardens.bushes.push([Math.round(x * 100) / 100, Math.round(y * 100) / 100, red && k % 3 === 0 ? 1 : 0]);
          grid[cy][cx] = Terrain.HedgeFoot;
        }
      });
  for (const [u, v, size] of trees) {
    const [x, y] = at([u, v]);
    const radius = Math.round(size * 0.65);
    const [cx, cy] = [Math.floor(x), Math.floor(y + radius / 32)];
    if (!free(cx, cy)) continue;
    teardropGardens.trees.push([Math.round(x * 100) / 100, Math.round(y * 100) / 100, radius]);
    if (clear(cx + 0.5, cy + 0.5) >= 0.4) grid[cy][cx] = Terrain.HedgeFoot;
  }
}

// ---------- Starting point ----------

const walkable = (x: number, y: number) =>
  inside(x, y) && firm(grid[y][x]) && !occupied.has(`${x},${y}`);

/** Connected walkable areas, largest first. */
function regions(): Pt[][] {
  const seen = new Set<number>();
  const found: Pt[][] = [];
  eachCell({ x0: 0, y0: 0, x1: width, y1: height }, (sx, sy) => {
    if (!walkable(sx, sy) || seen.has(sy * width + sx)) return;
    const region: Pt[] = [[sx, sy]];
    seen.add(sy * width + sx);
    for (let i = 0; i < region.length; i++)
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [x, y] = [region[i][0] + dx, region[i][1] + dy];
        if (!walkable(x, y) || seen.has(y * width + x)) continue;
        seen.add(y * width + x);
        region.push([x, y]);
      }
    found.push(region);
  });
  return found.sort((a, b) => b.length - a.length);
}

// ---------- Parked cars ----------

const BUSY = 0.6;
/** Parks a car in some of the bays of a car park, whose lines are on the even tiles. */
function park(kind: 'parked' | 'parkedside', tile: string, wide: number, high: number) {
  const free = (x: number, y: number) => grid[y]?.[x] === tile && !occupied.has(`${x},${y}`);
  const sideways = kind === 'parkedside';
  // Bays start at the edge of the car park that is at their head or at their tail
  eachCell({ x0: 0, y0: 0, x1: width, y1: height }, (x, y) => {
    if ((sideways ? y : x) % 2) return;
    const along = (d: number) => (sideways ? grid[y]?.[x + d] : grid[y + d]?.[x]) === tile;
    const deep = sideways ? wide : high;
    const first = !along(-1);
    const last = !along(deep) || (sideways && first);
    const second = sideways && along(-1) && !along(-deep - 1) && !along(deep);
    if (!first && !last && !second) return;
    for (let dy = 0; dy < high; dy++) for (let dx = 0; dx < wide; dx++) if (!free(x + dx, y + dy)) return;
    if (hash(x, y) > BUSY) return;
    for (let dy = 0; dy < high; dy++) for (let dx = 0; dx < wide; dx++) occupied.set(`${x + dx},${y + dy}`, -1);
    buildings.push({ id: 0, kind, roof: 'slate', x, y, rows: Array<string>(high).fill('#'.repeat(wide)) });
  });
}
park('parked', Terrain.Parking, 2, 3);
park('parkedside', Terrain.SideParking, 3, 2);

const areas = regions();

/** Tile in the list closest to a real-world point. */
function closest(cells: Pt[], place: { lat: number; lon: number }): { x: number; y: number } {
  const real = project(place.lat, place.lon);
  const [wx, wy] = drag(real).map((d, i) => d + real[i]);
  const away = (p: Pt) => Math.hypot(p[0] - wx, p[1] - wy);
  const [x, y] = cells.reduce((best, p) => (away(p) < away(best) ? p : best));
  return { x, y };
}
// Shores: sea touching sand, or the slipway, that can be reached on foot.
const shore = areas[0]
  .filter(([x, y]) => isSand(grid[y][x]) || grid[y][x] === Terrain.Slip || grid[y][x] === Terrain.Concrete)
  .flatMap(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]): Pt => [x + dx, y + dy]))
  .filter(([x, y]) => inside(x, y) && grid[y][x] === Terrain.Sea);
const places = config.places.map((p) => ({ name: p.name, ...closest(areas[0], p) }));
const rockTiles = grid.flatMap((row, y) => row.flatMap((t, x): Pt[] => (t === Terrain.Rock ? [[x, y]] : [])));
const gulls = config.gulls.map((g) => closest(rockTiles, g));
const herds = config.herds.map(({ lat, lon, kind, count }) => {
  const [x, y] = project(lat, lon).map(Math.floor);
  return { x, y, kind, count };
});
const vehicles = config.vehicles.map((v) => ({ kind: v.kind, ...(v.motor && { motor: true }), ...closest(v.kind === 'boat' ? shore : areas[0], v) }));

const head = {
  attribution: '© OpenStreetMap contributors (ODbL 1.0)',
  width,
  height,
  metersPerTile,
  origin: { lat: bounds.north, lon: bounds.west },
  spawn: closest(areas[0], config.spawn),
};

// Zebra crossings, moved along the street to where it has its own width, away from corners and junctions
const crossings: Crossing[] = [];
for (const e of elements) {
  if (e.type !== 'node' || e.tags?.highway !== 'crossing') continue;
  const [nx, ny] = nodes.get(e.id)!.map(Math.floor);
  const spot = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5]
    .flatMap((d) => [[nx, ny + d], [nx + d, ny]])
    .map(([x, y]) => crossingAt(x, y))
    .find((c) => c);
  if (spot) crossings.push(spot);
}
function crossingAt(x: number, y: number): Crossing | null {
  const road = (cx: number, cy: number) => grid[cy]?.[cx] === Terrain.Asphalt;
  if (!road(x, y)) return null;
  const run = (cx: number, cy: number, dx: number, dy: number) => {
    let [from, to] = [0, 0];
    while (road(cx + dx * (from - 1), cy + dy * (from - 1))) from--;
    while (road(cx + dx * (to + 1), cy + dy * (to + 1))) to++;
    return { from, size: to - from + 1 };
  };
  for (const upright of [true, false]) {
    const [dx, dy] = upright ? [1, 0] : [0, 1];
    const across = [-1, 0, 1, 2].map((d) => run(x + dy * d, y + dx * d, dx, dy));
    const { from, size } = across[1];
    if (size < 3 || size > 4 || across.some((a) => a.size !== size || a.from !== from)) continue;
    return upright ? { x: x + from, y, wide: size, high: 2 } : { x, y: y + from, wide: 2, high: size };
  }
  return null;
}

// ---------- Cars and walkers ----------

/** Keeps only the ends and corners of a way made of steps of one tile. */
const corners = (path: Pt[]) =>
  path.filter((p, i) => !i || i === path.length - 1 || p[0] - path[i - 1][0] !== path[i + 1][0] - p[0] || p[1] - path[i - 1][1] !== path[i + 1][1] - p[1]);

/** Middle line of the streets, tile by tile, with the neighbours one can drive on to. */
const lanes = new Map<string, { at: Pt; wide: number; next: Set<string> }>();
roads.forEach(({ id, tags }, i) => {
  if (!tags || !['tertiary', 'unclassified', 'residential'].includes(tags.highway) || replaced.has(id)) return;
  const wide = Math.round(METERS[tags.highway] / metersPerTile);
  const stop = (x: number, y: number) => {
    if (!inside(x, y) || !isStreet(grid[y][x])) return null;
    const key = `${x},${y}`;
    const spot = lanes.get(key) ?? { at: [x, y] as Pt, wide, next: new Set<string>() };
    spot.wide = Math.max(spot.wide, wide);
    lanes.set(key, spot);
    return key;
  };
  for (const pts of straight.lines[i])
    for (let n = 1; n < pts.length; n++) {
      const [[x0, y0], [x1, y1]] = [pts[n - 1], pts[n]];
      const size = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); // in a diagonal, both at once
      for (let d = 0; d < size; d++) {
        const at = (k: number) => stop(x0 + Math.sign(x1 - x0) * k, y0 + Math.sign(y1 - y0) * k);
        const [a, b] = [at(d), at(d + 1)];
        if (!a || !b) continue;
        lanes.get(a)!.next.add(b);
        if (tags.oneway !== 'yes') lanes.get(b)!.next.add(a);
      }
    }
});
function driven(from: string, to: string): string[] | null {
  const before = new Map([[from, '']]);
  for (const key of before.keys()) {
    if (key === to) {
      const path = [key];
      while (before.get(path[0])) path.unshift(before.get(path[0])!);
      return path;
    }
    for (const next of lanes.get(key)!.next) if (!before.has(next)) before.set(next, key);
  }
  return null;
}
/** Where the streets leave the map. */
const exits = [...lanes].filter(([, { at: [x, y] }]) => x === 0 || y === 0 || x === width - 1 || y === height - 1).map(([key]) => key);
const drives: Drive[] = [];
for (const from of exits)
  for (const to of exits) {
    if (from === to) continue;
    for (const via of [null, ...config.traffic]) {
      let path = via ? null : driven(from, to);
      if (via) {
        const [vx, vy] = drag(project(via.lat, via.lon));
        const middle = [...lanes].reduce((a, b) => (Math.hypot(b[1].at[0] - vx, b[1].at[1] - vy) < Math.hypot(a[1].at[0] - vx, a[1].at[1] - vy) ? b : a))[0];
        const [one, two] = [driven(from, middle), driven(middle, to)];
        if (one && two) path = [...one, ...two.slice(1)];
      }
      // Without turning back
      if (!path || new Set(path).size < path.length) continue;
      if (path.length < 80) continue;
      const spots = path.map((key) => lanes.get(key)!);
      const wideAfter = (i: number) => Math.min(spots[Math.max(i, 0)].wide, (spots[i + 1] ?? spots[i]).wide);
      const ends = new Set(corners(spots.map(({ at }) => at)));
      // Also where the street gets wider or narrower
      const drive = spots.flatMap(({ at }, i): Drive => (ends.has(at) || wideAfter(i) !== wideAfter(i - 1) ? [[...at, wideAfter(i)]] : []));
      const text = JSON.stringify(drive);
      if (!drives.some((d) => JSON.stringify(d) === text)) drives.push(drive);
    }
  }

/** Preference for walking there: the lower, the better. */
const EFFORT: Record<string, number> = { [Terrain.Square]: 1, [Terrain.Paved]: 1, [Terrain.Pavement]: 1, [Terrain.Path]: 1, [Terrain.Concrete]: 1, [Terrain.Steps]: 1.5, [Terrain.SideSteps]: 1.5, [Terrain.Sand]: 2, [Terrain.WetSand]: 8 };
function walked(from: Pt, to: Pt): Pt[] {
  const near = (x: number, y: number, t: string) => SIDES.some(([dx, dy]) => grid[y + dy]?.[x + dx] !== t);
  /** Along the edge of the road, not in the middle. */
  const effort = (x: number, y: number) => EFFORT[grid[y][x]] ?? (grid[y][x] === Terrain.Asphalt ? (near(x, y, Terrain.Asphalt) ? 1.6 : 5) : 4);
  const id = (x: number, y: number, d: number) => (y * width + x) * 4 + d;
  const cost = new Map<number, number>();
  const before = new Map<number, number>();
  const queue: number[][] = []; // buckets by cost, in tenths
  const push = (key: number, c: number, prev: number) => {
    if (c >= (cost.get(key) ?? Infinity)) return;
    cost.set(key, c);
    before.set(key, prev);
    (queue[Math.round(c * 10)] ??= []).push(key);
  };
  for (let d = 0; d < 4; d++) push(id(from[0], from[1], d), 0, -1);
  for (let c = 0; c < queue.length; c++)
    for (const key of queue[c] ?? []) {
      if (Math.round(cost.get(key)! * 10) !== c) continue;
      const [x, y, d] = [(key >> 2) % width, Math.floor((key >> 2) / width), key & 3];
      if (x === to[0] && y === to[1]) {
        const path: Pt[] = [];
        for (let k = key; k >= 0; k = before.get(k)!) path.unshift([(k >> 2) % width, Math.floor((k >> 2) / width)]);
        return path;
      }
      SIDES.forEach(([dx, dy], n) => {
        const [nx, ny] = [x + dx, y + dy];
        if (inside(nx, ny) && !occupied.has(`${nx},${ny}`) && firm(grid[ny][nx] as Terrain)) push(id(nx, ny, n), cost.get(key)! + effort(nx, ny) + (n === d ? 0 : 2), key);
      });
    }
  throw new Error(`There is no way to walk from ${from} to ${to}`);
}
// The pumping station stands on a rhombus: only the tiles its drawing reaches are built
for (const b of buildings.filter((o) => o.kind === 'pumping')) {
  /** Its outline covers, on each column of pixels, from the edge of the roof down to the foot of the wall. */
  const covers = (x: number, y: number) => {
    const rise = (Math.abs(x - 80) * 40) / 80;
    return x > 0 && x < 160 && y - 4 > rise && y - 4 < 140 - rise;
  };
  b.rows = b.rows.map((row, dy) =>
    [...row].map((_, dx) => (Array.from({ length: 64 }, (_, i) => covers(dx * 16 + (i % 8) * 2 + 1, dy * 16 + Math.floor(i / 8) * 2 + 1)).some(Boolean) ? '#' : ' ')).join(''));
}

const strolls = config.strolls.map(([from, to]) => {
  const [a, b] = [from, to].map((name): Pt => {
    const place = places.find((p) => p.name === name);
    if (!place) throw new Error(`Unknown place in a stroll: ${name}`);
    return [place.x, place.y];
  });
  return corners(walked(a, b));
});

// ---------- People on the beach ----------

const trodden = new Set(strolls.flatMap((s) => s.slice(1).flatMap(([x1, y1], i) => {
  const [x0, y0] = s[i];
  const size = Math.abs(x1 - x0) + Math.abs(y1 - y0);
  return Array.from({ length: size + 1 }, (_, d) => `${x0 + Math.sign(x1 - x0) * d},${y0 + Math.sign(y1 - y0) * d}`);
})));
/** Picks tiles in a stable random order, far enough from each other. */
function scatter(cells: Pt[], most: number, gap: number, clear: (x: number, y: number) => boolean) {
  const chosen: { x: number; y: number }[] = [];
  for (const [x, y] of [...cells].sort((a, b) => hash(...a) - hash(...b))) {
    if (chosen.length >= most) break;
    if (chosen.every((o) => Math.hypot(o.x - x, o.y - y) >= gap) && clear(x, y)) chosen.push({ x, y });
  }
  return chosen;
}
const around = (size: number, from: number, test: (x: number, y: number) => boolean) => {
  for (let dy = from; dy < size; dy++) for (let dx = from; dx < size; dx++) if (!test(dx, dy)) return false;
  return true;
};
const sunbathers = scatter(areas[0], config.beach.sunbathers, 5, (x, y) =>
  around(4, -1, (dx, dy) => grid[y + dy]?.[x + dx] === Terrain.Sand && !occupied.has(`${x + dx},${y + dy}`) && !trodden.has(`${x + dx},${y + dy}`)) &&
  !vehicles.some((v) => Math.hypot(v.x - x - 1, v.y - y - 1) < 4));
// Where the water is still shallow: from one to four tiles from the shore
const shallow = new Map(shore.filter(([x, y]) => SIDES.some(([dx, dy]) => isSand(grid[y + dy]?.[x + dx] ?? ''))).map((p) => [p.join(), p]));
const bathing = [...shallow.values()].map(([x, y]): Pt => [x, y - 2]).filter(([x, y]) => inside(x, y - 1));
const bathers = scatter(bathing, config.beach.bathers, 4, (x, y) =>
  around(2, -1, (dx, dy) => grid[y + dy]?.[x + dx] === Terrain.Sea && !occupied.has(`${x + dx},${y + dy}`)) && !vehicles.some((v) => Math.hypot(v.x - x, v.y - y) < 4));

// ---------- Insides of buildings ----------

/** Rows and columns of darkness around each one, so that nothing else is seen from it. */
const MARGIN = 14;
const interiors: Interior[] = [];
const dark = (n: number) => Terrain.Dark.repeat(n);
const darkness = Array<string>(MARGIN).fill(dark(width));
const addInterior = (kind: InteriorKind, name: string, enter: string, outside: { x: number; y: number }) => {
  const plan = PLANS[kind];
  const wide = plan[0].length;
  if (!interiors.length) grid.push(...darkness.map((row) => [...row]));
  const [x, y] = [Math.floor((width - wide) / 2), grid.length];
  interiors.push({
    kind, name, enter, x, y, wide, high: plan.length,
    inside: { x: x + plan.at(-1)!.indexOf('x'), y: y + plan.length - 1 }, outside,
  });
  const rows = plan.map((row) => dark(x) + [...row].map((c) => (isFloor(c) ? Terrain.Floor : Terrain.Dark)).join('') + dark(width - x - wide));
  grid.push(...[...rows, ...darkness].map((row) => [...row]) as typeof grid);
};
const churchDoor = doorOf(buildings.find((b) => b.kind === 'church')!);
addInterior('church', 'Iglesia de San Salvador', 'Entrar en la iglesia', { x: churchDoor.x, y: churchDoor.y + 1 });
const chiki = buildings.find((b) => b.kind === 'chiki')!;
addInterior('chiki', 'Chiki Bar', 'Entrar en el Chiki Bar', { x: chiki.x + 5, y: chiki.y + chiki.rows.length });
const market = buildings.find((b) => b.kind === 'market')!;
addInterior('market', 'Supermercado Peñamesada', 'Entrar en el supermercado', { x: market.x + 9, y: market.y + market.rows.length });

const list = (items: unknown[]) => `[\n${items.map((i) => `  ${JSON.stringify(i)}`).join(',\n')}\n]`;
// ---------- Enclosure of the cul-de-sac ----------

// White lattice on stone all around the teardrop of El Bosque, from the wall of one street to that of the other, with a
// gate where each way arrives; the gates are told apart by their bearing, as seen in Street View.
for (const island of islands) {
  const { x: cx, y: cy } = island.bulb;
  const fence: Fence = { radius: 8.75, from: 328, to: 212, gates: [] };
  const ways: number[] = [];
  eachCell({ x0: Math.floor(cx - 10), y0: Math.floor(cy - 10), x1: Math.ceil(cx + 10), y1: Math.ceil(cy + 10) }, (x, y) => {
    const [dx, dy] = [x + 0.5 - cx, y + 0.5 - cy];
    const b = fenceBearing(dx, dy);
    if (Math.abs(Math.hypot(dx, dy) - fence.radius) > 0.5 || (b < fence.from && b > fence.to)) return;
    const way = teardropGardens.ways.some((w) => w.points.slice(1).some((to, i) => distToSegment(x + 0.5, y + 0.5, w.points[i], to) < w.wide / 2));
    if (grid[y][x] === Terrain.Paved || way) ways.push(b);
    else if (!isStreet(grid[y][x]) && !occupied.has(`${x},${y}`)) grid[y][x] = Terrain.CurvedWall;
  });
  const half = (0.75 / fence.radius) * (180 / Math.PI);
  // Clockwise from the start of the fence, joining the cells of a wide way
  for (const b of ways.map((w) => (w - fence.from + 360) % 360).sort((a, z) => a - z)) {
    const at = (b + fence.from) % 360;
    const kind = at >= 300 || at < 40 ? 'wood' : at < 62 ? 'green' : at >= 95 && at < 112 ? 'navy' : 'iron';
    const [from, to] = [(at - half + 360) % 360, (at + half) % 360];
    const last = fence.gates[fence.gates.length - 1];
    if (last && (from - last.to + 360) % 360 > 180) last.to = to;
    else fence.gates.push({ from, to, kind });
  }
  console.log('fence gates', fence.gates.map((g) => `${Math.round(g.from)}-${Math.round(g.to)} ${g.kind}`).join(', '));
  island.fence = fence;
}

// ---------- Doors around the teardrop ----------

// The doors of the houses around the teardrop, where their ways arrive, or on the side of the bulb
{
  const bulb = islands[0].bulb;
  const toWay = (x: number, y: number) => Math.min(...teardropGardens.ways.flatMap((w) => w.points.slice(1).map((to, i) => distToSegment(x, y, w.points[i], to) - w.wide / 2)));
  // Each door, where its way arrives, or on the side of the bulb
  // What can be walked to, lawns included, now that the enclosure stands
  const open = (x: number, y: number) => inside(x, y) && isWalkableTerrain(grid[y][x]) && !occupied.has(`${x},${y}`);
  const queue: Pt[] = [areas[0][0]];
  const joined = new Set([`${areas[0][0][0]},${areas[0][0][1]}`]);
  for (const [x, y] of queue)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [nx, ny] = [x + dx, y + dy];
      if (!open(nx, ny) || joined.has(`${nx},${ny}`)) continue;
      joined.add(`${nx},${ny}`);
      queue.push([nx, ny]);
    }
  for (const b of buildings) {
    if (b.kind !== 'bulbhouse') continue;
    const cells = b.rows.flatMap((row, dy) => [...row].flatMap((c, dx): Pt[] => (c === '#' ? [[b.x + dx, b.y + dy]] : [])));
    const away = ([x, y]: Pt) => {
      const beside = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]): Pt => [x + dx, y + dy]).filter(([ax, ay]) => joined.has(`${ax},${ay}`) && Math.hypot(ax + 0.5 - bulb.x, ay + 0.5 - bulb.y) > 9.5);
      return beside.length ? Math.max(0, Math.min(...beside.map(([ax, ay]) => toWay(ax + 0.5, ay + 0.5)))) * 100 + Math.hypot(x + 0.5 - bulb.x, y + 0.5 - bulb.y) : 1e9;
    };
    const [door] = cells.sort((a, z) => away(a) - away(z));
    b.door = { x: door[0], y: door[1] };
  }
}

writeFileSync(
  new URL('../src/map.json', import.meta.url),
  `${JSON.stringify({ ...head, height: grid.length, outdoors: height }).slice(0, -1)},\n"terrain":${list(grid.map((r) => r.join('')))},\n"buildings":${list(buildings)},\n"interiors":${list(interiors)},\n"islands":${list(islands)},\n"gardens":${JSON.stringify(teardropGardens)},\n"courts":${list(courts)},\n"crossings":${list(crossings)},\n"drives":${list(drives)},\n"strolls":${list(strolls)},\n"sunbathers":${list(sunbathers)},\n"bathers":${list(bathers)},\n"vehicles":${list(vehicles)},\n"herds":${list(herds)},\n"gulls":${list(gulls)},\n"places":${list(places)}}\n`,
);
const total = areas.reduce((n, r) => n + r.length, 0);
console.log(`${width}×${height} tiles, ${buildings.length} buildings (out of ${buildingShapes.length} in OSM)`);
console.log(`Walkable and connected: ${((100 * areas[0].length) / total).toFixed(1)}% of ${total} (${areas.length} areas: ${areas.slice(0, 8).map((a) => `${a.length}@${a[0]}`).join(' ')})`);
