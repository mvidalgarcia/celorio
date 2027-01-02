/**
 * What years of use leave on the ground: worn asphalt with patches, cracks, manholes and drains, pavements whose slabs
 * do not match, trodden paths. Everything depends only on where it is, so that it is always the same.
 */
import { Terrain, type WorldMap } from '../core/map.ts';
import { hash } from '../core/route.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  worn: '#b0b0ba', dark: '#9e9eaa', grit: '#94949f', patch: '#9696a3', seam: '#84848f', crack: '#7e7e8a', weed: '#78a858', weedLight: '#98c470',
  iron: '#6c6c78', ironDark: '#4c4c58', ironLight: '#8c8c98', oil: '#82828e',
  slabs: ['#e8e4d8', '#e0dccf', '#ece8de', '#d8d3c5'], joint: '#c2bdaf', blush: ['#dcbcac', '#d4b09e'], kerb: '#aaa69a', kerbLight: '#c0bcb0', kerbDark: '#74707c',
  cobbles: ['#ecdcc4', '#e6d4ba', '#f0e2cc', '#e2ceb2'], cobbleJoint: '#d4c0a2', bricks: ['#dccdb0', '#d4c3a4', '#e2d5ba', '#ceba9a'], brickJoint: '#bcab8a',
  pebble: '#ecd0a0', pebbleDark: '#a87c48', rut: '#cba262',
};

/** Smooth noise between 0 and 1, which changes about every `scale` units. */
function drift(x: number, y: number, scale: number, salt: number) {
  const [u, v] = [x / scale, y / scale];
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const ease = (t: number) => t * t * (3 - 2 * t);
  const [a, b] = [ease(u - i), ease(v - j)];
  const at = (p: number, q: number) => hash(p * 7 + salt, q * 13 - salt);
  return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
}

/** The order in which a 4×4 square fills up, so that one tone fades into the next. */
const FADE = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Large stains of a second and a third tone over the one already painted. */
export function mottle(c: Ctx, x: number, y: number, px: number, py: number, tile: number, low: string, high: string, scale: number, amount: number) {
  for (let v = 0; v < tile; v += 2)
    for (let u = 0; u < tile; u += 2) {
      const n = drift(x + u / tile, y + v / tile, scale, amount * 100) + (FADE[((v / 2) % 4) * 4 + ((u / 2) % 4)] / 16 - 0.5) * 0.22;
      if (n > amount && n < 1 - amount) continue;
      c.fillStyle = n <= amount ? low : high;
      c.fillRect(px + u, py + v, 2, 2);
    }
}

/** Calls back with each square of `size` tiles whose things can reach this tile, and the pixel where it starts as seen from it. */
function squares(x: number, y: number, size: number, tile: number, each: (i: number, j: number, dx: number, dy: number) => void) {
  const [i, j] = [Math.floor(x / size), Math.floor(y / size)];
  for (const q of [j - 1, j]) for (const p of [i - 1, i]) each(p, q, (p * size - x) * tile, (q * size - y) * tile);
}

/** The roadway, without its lines. */
export function asphalt(c: Ctx, w: WorldMap, x: number, y: number, px: number, py: number, tile: number) {
  mottle(c, x, y, px, py, tile, C.dark, C.worn, 5, 0.34);
  const dot = (color: string, u: number, v: number, a: number, b: number) => {
    const [x0, y0, x1, y1] = [Math.max(0, u), Math.max(0, v), Math.min(tile, u + a), Math.min(tile, v + b)];
    if (x1 <= x0 || y1 <= y0) return;
    c.fillStyle = color;
    c.fillRect(px + x0, py + y0, x1 - x0, y1 - y0);
  };
  for (let i = 0; i < 5; i++) dot(i % 2 ? C.grit : '#bcbcc6', Math.floor(hash(x * 9 + i, y) * tile), Math.floor(hash(x, y * 9 + i) * tile), 1, 1);
  // Where they dug to lay a pipe and filled it in again
  squares(x, y, 9, tile, (i, j, dx, dy) => {
    if (hash(i + 31, j) > 0.5) return;
    const [u, v] = [dx + Math.floor(hash(i, j + 40) * 100), dy + Math.floor(hash(i, j + 50) * 100)];
    const upright = hash(i, j + 60) > 0.5;
    const [long, thick] = [28 + Math.floor(hash(i, j + 70) * 50), 9 + Math.floor(hash(i, j + 80) * 12)];
    const [a, b] = upright ? [thick, long] : [long, thick];
    dot(C.seam, u, v, a, b);
    dot(C.patch, u + 1, v + 1, a - 2, b - 2);
    for (let k = 0; k < 9; k++) dot(k % 2 ? C.seam : C.dark, u + 2 + Math.floor(hash(i + k, j + 90) * (a - 4)), v + 2 + Math.floor(hash(i + k, j + 91) * (b - 4)), 1, 1);
  });
  // Cracks that wander off, with grass growing in some
  squares(x, y, 7, tile, (i, j, dx, dy) => {
    if (hash(i, j + 7) > 0.42) return;
    let [u, v] = [dx + Math.floor(hash(i + 3, j) * 90), dy + Math.floor(hash(i + 4, j) * 90)];
    const upright = hash(i + 5, j) > 0.5;
    const green = hash(i + 6, j) > 0.55;
    for (let k = 0; k < 26 + hash(i + 8, j) * 40; k++) {
      const side = Math.floor(hash(i * 50 + k, j + 9) * 3) - 1;
      if (upright) [u, v] = [u + side, v + 1];
      else [u, v] = [u + 1, v + side];
      dot(C.crack, u, v, 1, 1);
      if (green && hash(i * 50 + k, j + 10) > 0.72) dot(hash(k, j) > 0.5 ? C.weed : C.weedLight, u + 1, v, 2, 1);
    }
  });
  // In El Bosque a narrow pavement runs along the garden walls, lower where the cars go in
  for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    const n = w.terrain(x + dx, y + dy);
    if (n !== Terrain.GardenWall && n !== Terrain.Gate) continue;
    const gate = n === Terrain.Gate;
    /** A strip `deep` pixels from the wall. */
    const strip = (color: string, deep: number, thick: number, from = 0, long = tile) =>
      dy ? dot(color, from, dy < 0 ? deep : tile - deep - thick, long, thick) : dot(color, dx < 0 ? deep : tile - deep - thick, from, thick, long);
    strip(C.joint, 0, 7);
    for (const from of [0, 4, 8, 12]) {
      const h = hash(x * 4 + from, y * 4 + dx + dy * 2);
      strip(C.blush[h > 0.5 ? 0 : 1], 0, 3, from, 3);
      strip(h > 0.8 ? '#dcccbc' : C.blush[h > 0.3 ? 0 : 1], 4, 3, from, 3);
    }
    strip(gate ? '#b8b4a8' : C.kerb, 7, 2);
    if (!gate) {
      strip(C.kerbLight, 7, 1);
      strip(C.kerbDark, 8, 1);
      strip(C.kerbDark, 7, 2, (x + y) % 2 ? 3 : 11, 1);
    }
  }
  // Grit and weeds gather along the edges
  const road = (dx: number, dy: number) => ON_ROAD.has(w.terrain(x + dx, y + dy));
  for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    if (road(dx, dy)) continue;
    for (let k = 0; k < tile; k++) {
      const h = hash(x * 16 + k, y * 16 + dx * 3 + dy);
      if (h > 0.55) continue;
      const deep = h > 0.3 ? 2 : h > 0.12 ? 3 : 4;
      const color = h < 0.05 ? C.weed : C.grit;
      if (dy) dot(color, k, dy < 0 ? deep : tile - 1 - deep, 1, 1);
      else dot(color, dx < 0 ? deep : tile - 1 - deep, k, 1, 1);
    }
  }
}

const ON_ROAD = new Set<Terrain>([Terrain.Asphalt, Terrain.Parking, Terrain.SideParking, Terrain.Island, Terrain.Bulb]);

/** Lids and grates of the drains, over the painted lines. */
export function ironwork(c: Ctx, w: WorldMap, x: number, y: number, px: number, py: number, tile: number) {
  const r = (color: string, u: number, v: number, a: number, b: number) => {
    c.fillStyle = color;
    c.fillRect(px + u, py + v, a, b);
  };
  const road = (dx: number, dy: number) => w.terrain(x + dx, y + dy) === Terrain.Asphalt;
  const zebra = w.data.crossings.some((z) => x >= z.x - 1 && x <= z.x + z.wide && y >= z.y - 1 && y <= z.y + z.high);
  if (zebra) return;
  const around = [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => road(dx, dy)));
  if (around) {
    // At most one in each square of 16 tiles: the one that comes first, in an order of its own
    const order = (a: number, b: number) => hash(a * 5, b * 3);
    const [i, j] = [Math.floor(x / 16) * 16, Math.floor(y / 16) * 16];
    for (let b = j; b < j + 16; b++)
      for (let a = i; a < i + 16; a++)
        if (order(a, b) < order(x, y) && [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => w.terrain(a + dx, b + dy) === Terrain.Asphalt))) return;
    r(C.ironDark, 5, 3, 7, 11);
    r(C.ironDark, 3, 5, 11, 7);
    r(C.iron, 5, 4, 7, 9);
    r(C.iron, 4, 5, 9, 7);
    for (let k = 5; k < 12; k += 2) r(C.ironLight, k, 5 + (k % 4 === 1 ? 0 : 1), 1, 6);
    r(C.ironDark, 8, 8, 1, 1);
    return;
  }
  // Grates against the kerb
  if (hash(x * 3, y * 5) > 0.035) return;
  for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    if (road(dx, dy) || !road(-dx, -dy) || (dy ? !road(1, 0) || !road(-1, 0) : !road(0, 1) || !road(0, -1))) continue;
    const at = dx + dy < 0 ? 2 : tile - 7;
    if (dy) {
      r(C.ironDark, 2, at, 12, 5);
      for (let k = 3; k < 13; k += 2) r(C.ironLight, k, at + 1, 1, 3);
    } else {
      r(C.ironDark, at, 2, 5, 12);
      for (let k = 3; k < 13; k += 2) r(C.ironLight, at + 1, k, 3, 1);
    }
    return;
  }
}

/** Oil that parked cars drip, and the worn ground under their wheels. */
export function bay(c: Ctx, x: number, y: number, px: number, py: number, tile: number) {
  mottle(c, x, y, px, py, tile, '#8a8a96', '#9e9ea8', 4, 0.34);
  if (hash(x * 3, y * 7) > 0.16) return;
  const [u, v] = [3 + Math.floor(hash(x, y + 1) * 6), 3 + Math.floor(hash(x, y + 2) * 7)];
  c.fillStyle = C.oil;
  c.fillRect(px + u, py + v + 1, 6, 2);
  c.fillRect(px + u + 1, py + v, 3, 4);
  c.fillStyle = '#74747f';
  c.fillRect(px + u + 2, py + v + 1, 2, 2);
}

/** Pavement of slabs, with a kerb of stone and a reddish course beside it on the sides of the cars. */
export function pavement(c: Ctx, x: number, y: number, px: number, py: number, tile: number, road: (dx: number, dy: number) => boolean) {
  const r = (color: string, u: number, v: number, a: number, b: number) => {
    c.fillStyle = color;
    c.fillRect(px + u, py + v, a, b);
  };
  const sides = { west: road(-1, 0), east: road(1, 0), north: road(0, -1), south: road(0, 1) };
  for (const v of [0, 8])
    for (const u of [0, 8]) {
      const h = hash(x * 2 + u / 8, y * 2 + v / 8);
      const course = (sides.west && !u) || (sides.east && u) || (sides.north && !v) || (sides.south && v);
      const tones = course ? C.blush : C.slabs;
      r(C.joint, u, v, 8, 8);
      r(tones[Math.floor(h * 97) % tones.length], u + 1, v + 1, 7, 7);
      if (h > 0.965) for (let k = 0; k < 6; k++) r(C.joint, u + 1 + k, v + 2 + Math.floor(k * 0.7 + hash(x + k, y) * 2), 1, 1); // cracked
      else if (h < 0.05) r(C.weed, u, v + 2 + Math.floor(h * 80), 1, 3);
    }
  // Lid of the water meter
  if (hash(x + 11, y * 3) > 0.94 && !Object.values(sides).some(Boolean)) {
    r(C.ironDark, 4, 4, 9, 7);
    r(C.iron, 5, 5, 7, 5);
    r(C.ironLight, 6, 6, 5, 1);
    r(C.ironLight, 6, 8, 5, 1);
  }
  const kerb = (upright: boolean, far: boolean) => {
    const [at, edge] = far ? [tile - 4, tile - 1] : [0, 0];
    if (upright) {
      r(C.kerb, at, 0, 4, tile);
      r(C.kerbLight, far ? at : at + 2, 0, 2, tile);
      r(C.kerbDark, edge, 0, 1, tile);
      r(C.kerbDark, at, (x * 5 + y) % 2 ? 7 : 15, 4, 1);
    } else {
      r(C.kerb, 0, at, tile, 4);
      r(C.kerbLight, 0, far ? at : at + 2, tile, 2);
      r(C.kerbDark, 0, edge, tile, 1);
      r(C.kerbDark, (y * 5 + x) % 2 ? 7 : 15, at, 1, 4);
    }
  };
  if (sides.west) kerb(true, false);
  if (sides.east) kerb(true, true);
  if (sides.north) kerb(false, false);
  if (sides.south) kerb(false, true);
}

/** The slabs of the squares and of the promenade. */
export function square(c: Ctx, x: number, y: number, px: number, py: number) {
  for (const v of [0, 8])
    for (const u of [0, 8]) {
      const h = hash(x * 2 + u / 8 + 5, y * 2 + v / 8);
      c.fillStyle = C.cobbleJoint;
      c.fillRect(px + u, py + v, 8, 8);
      // Bands of a darker tone every few metres
      const band = (x * 2 + u / 8) % 12 === 0 || (y * 2 + v / 8) % 12 === 0;
      c.fillStyle = band ? '#d8b99a' : C.cobbles[Math.floor(h * 97) % 4];
      c.fillRect(px + u, py + v, 7, 7);
      if (h > 0.985) {
        c.fillStyle = C.cobbleJoint;
        for (let k = 0; k < 6; k++) c.fillRect(px + u + k, py + v + 2 + Math.floor(k * 0.4 + hash(x + k, y) * 2), 1, 1);
      } else if (h < 0.018) {
        c.fillStyle = C.weed;
        c.fillRect(px + u + 2, py + v + 6, 3, 2);
      }
    }
}

/** Long bricks laid in courses, for the ways up to the doors. */
export function bricks(c: Ctx, x: number, y: number, px: number, py: number, tile: number) {
  c.fillStyle = C.brickJoint;
  c.fillRect(px, py, tile, tile);
  for (let row = 0; row < 4; row++)
    for (let k = row % 2 ? -4 : 0; k < tile; k += 8) {
      const [from, to] = [Math.max(0, k), Math.min(tile, k + 7)];
      // Half a brick here, and the other half in the next tile, of the same tone
      const column = x * 2 + (k + 4) / 8;
      c.fillStyle = C.bricks[Math.floor(hash(Math.floor(column * 2), y * 4 + row) * 97) % 4];
      c.fillRect(px + from, py + row * 4, to - from, 3);
    }
}

/** Earth with pebbles; on the widest ones, the grass grows between the ruts. */
export function track(c: Ctx, x: number, y: number, px: number, py: number, tile: number) {
  mottle(c, x, y, px, py, tile, C.rut, '#e0bc80', 3, 0.36);
  for (let k = 0; k < 6; k++) {
    const [u, v] = [Math.floor(hash(x * 7 + k, y) * 14), Math.floor(hash(x, y * 7 + k) * 15)];
    c.fillStyle = C.pebbleDark;
    c.fillRect(px + u, py + v + 1, 2, 1);
    c.fillStyle = C.pebble;
    c.fillRect(px + u, py + v, k % 3 ? 1 : 2, 1);
  }
  if (hash(x + 3, y + 8) > 0.8) {
    const [u, v] = [2 + Math.floor(hash(x, y) * 9), 2 + Math.floor(hash(y, x) * 9)];
    c.fillStyle = '#68b850';
    c.fillRect(px + u, py + v, 1, 3);
    c.fillRect(px + u + 2, py + v, 1, 3);
    c.fillStyle = '#a0e080';
    c.fillRect(px + u + 1, py + v - 1, 1, 3);
  }
}
