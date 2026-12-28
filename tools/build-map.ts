/** Convierte data/osm.json en la cuadrícula de tiles del juego (src/map.json). */
import { readFileSync, writeFileSync } from 'node:fs';
import { doorOf, insideIsland, isSand, isStreet, isWalkableTerrain, Terrain, type Building, type BuildingKind, type Island } from '../src/core/map.ts';
import { config } from './config.ts';
import { dragBy, FENCES, straighten, STREETS, type Pt } from './straighten.ts';

type Tags = Record<string, string>;
type OsmNode = { type: 'node'; id: number; lat: number; lon: number; tags?: Tags };
type OsmWay = { type: 'way'; id: number; nodes: number[]; tags?: Tags };
type OsmRelation = { type: 'relation'; id: number; members: { type: string; ref: number; role: string }[]; tags: Tags };
type Shape = { id: number; tags: Tags; rings: Pt[][]; nodes: number[] };

const { bounds, metersPerTile } = config;
const M_PER_LAT = 111_132;
const M_PER_LON = 111_320 * Math.cos((((bounds.south + bounds.north) / 2) * Math.PI) / 180);
const width = Math.round(((bounds.east - bounds.west) * M_PER_LON) / metersPerTile);
const height = Math.round(((bounds.north - bounds.south) * M_PER_LAT) / metersPerTile);

/** Coordenadas reales a tiles (con decimales; el centro de la celda x está en x + 0.5). */
const project = (lat: number, lon: number): Pt => [
  ((lon - bounds.west) * M_PER_LON) / metersPerTile,
  ((bounds.north - lat) * M_PER_LAT) / metersPerTile,
];

// ---------- Lectura ----------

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

// ---------- Calles rectas ----------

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
const straight = straighten(
  roads.map((w) => w.nodes.filter((id) => original.has(id))),
  (id) => original.get(id)!,
  STREETS,
);
// Todo lo demás acompaña a las calles: playa, muros, casas...
const drag = dragBy(straight.controls);
const nodes = new Map<number, Pt>();
for (const [id, p] of original) {
  const [dx, dy] = drag(p);
  nodes.set(id, [p[0] + dx, p[1] + dy]);
}
const points = (ids: number[]) => ids.map((id) => nodes.get(id)).filter((p): p is Pt => !!p);
const isClosed = (ids: number[]) => ids.length > 3 && ids[0] === ids.at(-1);

/** Une tramos sueltos en anillos cerrados. */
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
    if (isClosed(e.nodes)) shapes.push({ id: e.id, tags: e.tags, rings: [points(e.nodes)], nodes: e.nodes });
  } else if (e.type === 'relation') {
    const rings = joinRings(e.members.flatMap((m) => (m.type === 'way' && ways.has(m.ref) ? [ways.get(m.ref)!.nodes] : [])));
    shapes.push({ id: e.id, tags: e.tags, rings: rings.map(points), nodes: rings.flat() });
  }
}

// ---------- Geometría ----------

/** Regla par-impar, así los anillos interiores (patios) quedan huecos. */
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

/** Contorno convexo y cerrado: un borde limpio, sin picos. */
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

/** Traza una línea con anchura. Siempre deja un camino continuo sin saltos en diagonal. */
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

// ---------- Mar ----------

/** En OSM la costa se dibuja con la tierra a la izquierda y el agua a la derecha. */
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
    // En un vértice empatan dos segmentos: manda el que mira al punto más de frente.
    if (d < best - 1e-6 || (d < best + 1e-6 && Math.abs(cross) > bestOffset)) {
      best = d;
      bestOffset = Math.abs(cross);
      side = cross;
    }
  }
  return side > 0; // con la y hacia abajo, positivo es la derecha
}

// ---------- Terreno, de abajo arriba ----------

const sea = grid.map((row, y) => row.map((_, x) => coast.length > 0 && isSea(x + 0.5, y + 0.5)));
eachCell({ x0: 0, y0: 0, x1: width, y1: height }, (x, y) => {
  if (sea[y][x]) grid[y][x] = Terrain.Sea;
});

const fillWhere = (key: string, value: string, tile: Parameters<typeof fill>[1]) =>
  shapes.filter((s) => s.tags[key] === value).forEach((s) => fill(s, tile));
const onLand = (tile: string) => (x: number, y: number) => (sea[y][x] ? Terrain.Sea : tile);

fillWhere('landuse', 'meadow', Terrain.Meadow);
fillWhere('natural', 'wood', onLand(Terrain.Wood));
fillWhere('natural', 'scrub', onLand(Terrain.Scrub));
fillWhere('natural', 'bare_rock', Terrain.Rock);
fillWhere('landuse', 'cemetery', Terrain.Cemetery);

// Las playas de OSM llegan hasta la bajamar: lo que queda más allá de la costa es arena mojada.
const beach = (x: number, y: number) => (sea[y][x] ? Terrain.WetSand : Terrain.Sand);
fillWhere('natural', 'beach', beach);
fillWhere('natural', 'sand', beach);

// Donde la tierra toca el mar o la bajamar sin playa seca de por medio hay roca.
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

/** Setos y muros también se enderezan, para que corran paralelos a las calles. */
function strokeStraight(wanted: (tags: Tags) => boolean, tile: string) {
  const chosen = lines.filter((l) => wanted(l.tags)).map((l) => l.ids);
  for (const pts of straighten(chosen, (id) => nodes.get(id)!, FENCES).lines.flat())
    stroke(pts.map(([x, y]): Pt => [x + 0.5, y + 0.5]), 0, (x, y) => natural.has(grid[y][x]) && (grid[y][x] = tile));
}
strokeStraight((t) => t.natural === 'tree_row', Terrain.Wood);
strokeStraight((t) => t.barrier === 'wall' || t.barrier === 'fence', Terrain.Wall);

// ---------- Calles ----------

function roadTile(tags: Tags): string {
  if (tags.highway === 'steps') return Terrain.Steps;
  if (tags.highway === 'pedestrian') return Terrain.Square;
  const paved = /pav|concrete|sett|cobble/.test(tags.surface ?? '');
  if (['track', 'path', 'footway'].includes(tags.highway)) return paved ? Terrain.Paved : Terrain.Path;
  return paved ? Terrain.Paved : Terrain.Asphalt;
}

fillWhere('amenity', 'parking', Terrain.Parking);
for (const s of shapes) if (s.tags.highway && s.tags.area === 'yes') fill(s, Terrain.Square);

// Primero lo estrecho, para que en los cruces mande la calle principal.
roads
  .map((w, i) => ({ tags: w.tags!, parts: straight.lines[i] }))
  .sort((a, b) => METERS[a.tags.highway] - METERS[b.tags.highway])
  .forEach(({ tags, parts }) => {
    const tile = roadTile(tags);
    const wide = Math.max(2, Math.round(METERS[tags.highway] / metersPerTile));
    const before = Math.floor(wide / 2);
    for (const pts of parts)
      for (let i = 1; i < pts.length; i++) {
        const b = bbox([pts[i - 1], pts[i]]);
        eachCell({ x0: b.x0 - before, y0: b.y0 - before, x1: b.x1 - before + wide, y1: b.y1 - before + wide }, (x, y) => {
          // Una vía de aparcamiento no borra el propio aparcamiento ni una plaza.
          const keep = grid[y][x] === Terrain.Square || (grid[y][x] === Terrain.Parking && tags.highway === 'service');
          if (!keep) grid[y][x] = tile;
        });
      }
  });

// El lazo al final de una calle es un ensanche asfaltado con un parterre y su árbol en medio.
const islands: Island[] = [];
for (const { line, ring } of straight.loops) {
  const tile = roadTile(roads[line].tags!);
  const pts = hull(ring.map(([x, y]): Pt => [x + 0.5, y + 0.5]));
  fill({ id: 0, tags: {}, rings: [pts], nodes: [] }, tile);
  stroke(pts, 3, (x, y) => (grid[y][x] = tile));
  // En medio, un parterre en forma de lágrima con la punta hacia la entrada.
  const lane = hull(ring.slice(1, -2).map(([x, y]): Pt => [x + 0.5, y + 0.5]));
  const box = bbox(lane);
  const [mx, my] = [Math.round(box.x0 + box.x1) / 2, Math.round(box.y0 + box.y1) / 2];
  const [ex, ey] = [ring[0][0] - mx, ring[0][1] - my];
  const toward = Math.abs(ex) >= Math.abs(ey) ? { x: Math.sign(ex), y: 0 } : { x: 0, y: Math.sign(ey) };
  const [radius, length] = [2, 5.5];
  const back = (length - radius) / 2; // centra el conjunto, no el círculo
  const island: Island = { x: mx - toward.x * back, y: my - toward.y * back, radius, length, toward };
  islands.push(island);
  eachCell({ x0: Math.floor(mx - 8), y0: Math.floor(my - 8), x1: Math.ceil(mx + 8), y1: Math.ceil(my + 8) }, (x, y) => {
    let covered = 0;
    for (let i = 0; i < 16; i++) if (insideIsland(island, x + ((i % 4) + 0.5) / 4, y + (Math.floor(i / 4) + 0.5) / 4)) covered++;
    if (covered >= 5) grid[y][x] = Terrain.Island;
  });
}

// ---------- Retales ----------

// Al enderezar puede abrirse una rendija entre una plaza o aparcamiento y su calle: se cierra.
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

// Al pasar a cuadrícula quedan restos de hierba entre un paseo y la playa, o huecos sueltos en las calles.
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
  else if (street.length >= 6) grid[y][x] = street[0];
});

// ---------- Edificios ----------

function kindOf(tags: Tags, tiles: number): BuildingKind {
  if (tags.building === 'monastery') return 'convent';
  if (tags.building === 'church') return 'church';
  if (tags.tourism === 'hotel') return 'hotel';
  return tiles * metersPerTile ** 2 < 30 ? 'shed' : 'house';
}

// Los edificios que comparten nodos están pegados: se tratan como un bloque.
const buildingShapes = shapes.filter((s) => s.tags.building && s.rings.length);
const blocks: Shape[][] = [];
for (const s of buildingShapes) {
  const ids = new Set(s.nodes);
  const touching = blocks.filter((b) => b.some((o) => o.nodes.some((n) => ids.has(n))));
  touching.forEach((b) => blocks.splice(blocks.indexOf(b), 1));
  blocks.push([s, ...touching.flat()]);
}

/** Ángulo dominante de las paredes respecto a la cuadrícula, entre -45° y 45°. */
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

// Un edificio se mueve entero, sin deformarse, con el suelo que tiene debajo.
for (const block of blocks) {
  const pts = block.flatMap((s) => s.nodes.map((id) => original.get(id)).filter((p): p is Pt => !!p));
  const center: Pt = [pts.reduce((n, p) => n + p[0], 0) / pts.length, pts.reduce((n, p) => n + p[1], 0) / pts.length];
  const [dx, dy] = drag(center);
  for (const s of block) {
    const home = new Map(s.nodes.map((id) => [nodes.get(id), original.get(id)]));
    s.rings = s.rings.map((r) => r.map((p): Pt => [home.get(p)![0] + dx, home.get(p)![1] + dy]));
  }
}

/** Tiles que se puede apartar un edificio para no pisar una calle u otra casa. */
const REACH = 7;
const occupied = new Map<string, number>(); // celda -> bloque
const buildings: Building[] = [];
type Cell = { x: number; y: number; shape: Shape };

function rasterize(block: Shape[], angle: number): Cell[] {
  const all = block.flatMap((s) => s.rings.flat());
  const box = bbox(all);
  const cx = (box.x0 + box.x1) / 2;
  const cy = (box.y0 + box.y1) / 2;
  const [s, c] = [Math.sin(-angle), Math.cos(-angle)];
  const turn = ([x, y]: Pt): Pt => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
  const turned = block.map((shape) => ({ shape, rings: shape.rings.map((r) => r.map(turn)) }));
  // La iglesia va dentro del convento: los edificios pequeños tienen prioridad.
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

/** Quita salientes de menos de 3 tiles; si apenas queda casa, la cambia por un rectángulo de igual superficie. */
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
    inside(x, y) && (isStreet(grid[y][x]) || isSand(grid[y][x]) || grid[y][x] === Terrain.Sea || occupied.has(`${x},${y}`));
  let best = { cost: Infinity, cells: [] as Cell[] };
  // Se endereza a la cuadrícula y, si pisa la calle u otra casa, se desplaza un poco.
  for (const angle of [tilt(block), 0]) {
    const cells = rasterize(block, angle);
    for (let dy = -REACH; dy <= REACH; dy++)
      for (let dx = -REACH; dx <= REACH; dx++) {
        let cost = (Math.abs(dx) + Math.abs(dy)) * 0.6 + (angle ? 0 : cells.length * 0.15);
        for (const c of cells) {
          if (blocked(c.x + dx, c.y + dy)) cost += 3;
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
    buildings.push({ id: shape.id, kind: kindOf(shape.tags, cells.length), roof: ortho.roofs[shape.id] ?? 'tile', x: x0, y: y0, rows: rows.map((r) => r.join('')) });
  }
}

const size = (b: Shape[]) => rasterize(b, 0).length;
blocks
  .map((b) => ({ b, n: size(b) }))
  .sort((a, b) => b.n - a.n)
  .forEach(({ b }, i) => place(b, i));
buildings.sort((a, b) => a.y - b.y || a.x - b.x);

// Si hay una plaza delante de una iglesia, llega hasta su puerta a todo lo ancho.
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

// ---------- Caminitos de entrada ----------

/** Del portal a la calle más cercana, evitando casas y con las menos esquinas posibles. */
function pathToStreet(start: Spot): Spot[] | null {
  const TURN = 6;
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
      open.push({ x, y, dir, from: node, cost: node.cost + 1 + (dir === node.dir ? 0 : TURN) });
    });
  }
  return null;
}
// Solo en las casas que dan a un fondo de saco, como se ve en la foto aérea.
for (const island of islands) {
  const near = buildings
    .filter((b) => b.kind === 'house')
    .map((b) => ({ x: doorOf(b).x, y: doorOf(b).y + 1 }))
    .filter((d) => inside(d.x, d.y) && natural.has(grid[d.y][d.x]) && !occupied.has(`${d.x},${d.y}`))
    .map((door) => ({ door, away: Math.hypot(door.x - island.x, door.y - island.y) }))
    .filter((d) => d.away < 42)
    .sort((a, b) => a.away - b.away);
  const own = new Set<string>();
  for (const { door } of near) {
    const path = pathToStreet(door);
    if (!path) continue;
    const [end, ...rest] = path;
    if (Math.hypot(end.x - island.x, end.y - island.y) > 14 && !own.has(`${end.x},${end.y}`)) continue;
    for (const p of rest) {
      grid[p.y][p.x] = Terrain.Paved;
      own.add(`${p.x},${p.y}`);
    }
  }
}

// ---------- Árboles y arbustos ----------

// Lo visto en la foto aérea se desplaza igual que las calles y se planta donde quede sitio.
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
const bare = grid.map((r) => [...r]);
const plantable = (x: number, y: number) => inside(x, y) && natural.has(bare[y][x]) && !occupied.has(`${x},${y}`);
/** En los acantilados el viento solo deja matorral. */
const CLIFF = new Set<string>([Terrain.Sea, Terrain.WetSand, Terrain.Rock]);
function nearCliff(x: number, y: number): boolean {
  for (let dy = -14; dy <= 14; dy++)
    for (let dx = -14; dx <= 14; dx++) if (dx * dx + dy * dy <= 196 && CLIFF.has(bare[y + dy]?.[x + dx])) return true;
  return false;
}
// Rocas sueltas de la playa, sin tapar las bajadas desde la calle.
for (const key of rocks) {
  const [x, y] = key.split(',').map(Number);
  if (!inside(x, y) || !isSand(grid[y][x])) continue;
  let access = false;
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) access ||= isStreet(grid[y + dy]?.[x + dx] ?? '');
  if (!access) grid[y][x] = Terrain.Boulder;
}
// Un árbol ocupa un bloque de 2×2; si no cabe entero, queda uno pequeño.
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

// ---------- Punto de partida ----------

const walkable = (x: number, y: number) =>
  inside(x, y) && isWalkableTerrain(grid[y][x]) && !occupied.has(`${x},${y}`);

/** Zonas caminables conectadas, de mayor a menor. */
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

const areas = regions();
/** Tile de la lista más cercano a un punto real. */
function closest(cells: Pt[], place: { lat: number; lon: number }): { x: number; y: number } {
  const real = project(place.lat, place.lon);
  const [wx, wy] = drag(real).map((d, i) => d + real[i]);
  const away = (p: Pt) => Math.hypot(p[0] - wx, p[1] - wy);
  const [x, y] = cells.reduce((best, p) => (away(p) < away(best) ? p : best));
  return { x, y };
}
// Orillas: mar tocando arena a la que se llega andando.
const shore = areas[0]
  .filter(([x, y]) => isSand(grid[y][x]))
  .flatMap(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]): Pt => [x + dx, y + dy]))
  .filter(([x, y]) => inside(x, y) && grid[y][x] === Terrain.Sea);
const places = config.places.map((p) => ({ name: p.name, ...closest(areas[0], p) }));
const vehicles = config.vehicles.map((v) => ({ kind: v.kind, ...closest(v.kind === 'boat' ? shore : areas[0], v) }));

const head = {
  attribution: '© OpenStreetMap contributors (ODbL 1.0)',
  width,
  height,
  metersPerTile,
  origin: { lat: bounds.north, lon: bounds.west },
  spawn: closest(areas[0], config.spawn),
};
const list = (items: unknown[]) => `[\n${items.map((i) => `  ${JSON.stringify(i)}`).join(',\n')}\n]`;
writeFileSync(
  new URL('../src/map.json', import.meta.url),
  `${JSON.stringify(head).slice(0, -1)},\n"terrain":${list(grid.map((r) => r.join('')))},\n"buildings":${list(buildings)},\n"islands":${list(islands)},\n"vehicles":${list(vehicles)},\n"places":${list(places)}}\n`,
);
const total = areas.reduce((n, r) => n + r.length, 0);
console.log(`${width}×${height} tiles, ${buildings.length} edificios (de ${buildingShapes.length} en OSM)`);
console.log(`Caminable y conectado: ${((100 * areas[0].length) / total).toFixed(1)} % de ${total} (${areas.length} zonas: ${areas.slice(0, 8).map((a) => `${a.length}@${a[0]}`).join(' ')})`);
