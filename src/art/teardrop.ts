/** The cul-de-sac of El Bosque (Street View): the curved enclosure of the plots around it, its layered conifer and its cypresses. */
import { fenceBearing, type Fence, type Island } from '../core/map.ts';
import { hash } from '../core/route.ts';

type Ctx = CanvasRenderingContext2D;

const TILE = 16;
/** Heights and half thicknesses, in pixels. */
const LATTICE = 13, STONE = 8, PILLAR = 16, GATE = 13, HEDGE = 17;
const THIN = 2.2, POST = 3.6;
/** White lattice on the north and east, plain stone farther south. */
const LATTICE_UNTIL = 122;
/** Stretches with greenery over the wall, in compass degrees. */
const HEDGES = [[330, 345], [37, 46], [112, 124], [142, 158]];

const within = (b: number, from: number, to: number) => (from <= to ? b >= from && b <= to : b >= from || b <= to);
const STONES = ['#a89c8c', '#c8bca8', '#a89c8c', '#8c8074', '#b8a484'];

/** Colour of the enclosure that stands on the ground point `x, y` (pixels of the map) seen `h` pixels up, if any. */
function standing(f: Fence, cx: number, cy: number, x: number, y: number, h: number): string | undefined {
  const [dx, dy] = [x - cx, y - cy];
  const R = f.radius * TILE;
  const off = Math.hypot(dx, dy) - R;
  if (off < -POST || off > 9) return;
  const b = fenceBearing(dx, dy);
  if (!within(b, f.from, f.to)) return;
  const s = Math.floor((b * Math.PI * R) / 180);
  const gate = f.gates.find((g) => within(b, g.from, g.to));
  // Pillars on both sides of every gate, and now and then along the wall
  const toGate = Math.min(...f.gates.flatMap((g) => [g.from, g.to]).map((a) => Math.abs(((b - a + 540) % 360) - 180))) * ((Math.PI * R) / 180);
  const post = !gate && (toGate < 6 || (s % 52 < 7 && toGate > 20));
  if (post && Math.abs(off) <= POST && h <= PILLAR) return h === PILLAR ? '#fcfcf4' : h === PILLAR - 2 ? '#a8a498' : off > 1 || h < 2 ? '#d8d4c8' : '#f4f4ec';
  if (gate) {
    if (Math.abs(off) > THIN || h > GATE) return;
    if (gate.kind === 'wood') return h === GATE ? '#b88454' : s % 4 === 0 || h === 0 ? '#5c3c28' : h === 3 || h === 10 ? '#7c5030' : '#94643c';
    if (gate.kind === 'navy') return h === GATE ? '#48587c' : s % 7 === 0 || h === 0 ? '#1c2440' : '#2c3860';
    const [iron, light] = gate.kind === 'green' ? ['#2c7048', '#68a878'] : ['#282830', '#585860'];
    return h === GATE - 2 || h === 2 ? light : s % 3 === 0 ? iron : undefined;
  }
  // Greenery just behind the wall
  if (off > 2 && HEDGES.some(([a, z]) => within(b, a, z))) {
    const top = HEDGE - Math.floor(hash(s >> 2, 5) * 3);
    if (h <= top) return hash(s >> 1, h >> 1) > 0.62 ? '#4c9450' : h === top ? '#5ca458' : hash(s, h) > 0.75 ? '#245c38' : '#347444';
  }
  if (Math.abs(off) > THIN) return;
  const stone = STONES[Math.floor(hash((s + (h >> 1) * 3) >> 2, h >> 1) * STONES.length)];
  if (!within(b, f.from, LATTICE_UNTIL)) return h > STONE ? undefined : h === STONE ? '#d8d0bc' : h === 0 ? '#7c7064' : stone;
  if (h > LATTICE) return;
  if (h === LATTICE) return '#fcfcf4';
  if (h >= 7) return h < 12 && h % 2 === 0 && (s + (h % 4 === 0 ? 2 : 0)) % 4 < 2 ? '#74906c' : '#f4f4ec';
  return h === 6 ? '#c8c4b8' : h === 0 ? '#7c7064' : stone;
}

/** The part of the enclosure that falls in one cell, pixel by pixel for a clean curve. */
export function drawFence(c: Ctx, { fence: f, bulb }: Island, x: number, y: number, px: number, py: number) {
  if (!f) return;
  const [cx, cy] = [bulb.x * TILE, bulb.y * TILE];
  const near = Math.hypot((x + 0.5) * TILE - cx, (y + 0.5) * TILE - cy) - f.radius * TILE;
  if (near < -24 || near > 34) return;
  for (let v = 0; v < TILE; v++)
    for (let u = 0; u < TILE; u++) {
      const [mx, my] = [x * TILE + u + 0.5, y * TILE + v + 0.5];
      // Whatever stands farther south hides the rest
      let color: string | undefined;
      for (let h = HEDGE; h >= 0 && !color; h--) color = standing(f, cx, cy, mx, my + h, h);
      if (!color) {
        // The pavement goes on up to the foot of the wall
        const away = Math.hypot(mx - cx, my - cy);
        if (away >= bulb.outer * TILE - 1 && away < f.radius * TILE && within(fenceBearing(mx - cx, my - cy), f.from, f.to))
          color = standing(f, cx, cy, mx, my - 2, 0) ? '#b4a890' : '#dccdb0';
        else if (standing(f, cx, cy, mx, my - 2, 0)) color = 'rgba(40,40,72,.22)';
      }
      if (!color) continue;
      c.fillStyle = color;
      c.fillRect(px + u, py + v, 1, 1);
    }
}

/** The tree of the island: a low wide conifer with flat layers of yellowish green, and a shrub at its foot. `x, y` is the foot of the trunk. */
export function drawLayeredConifer(c: Ctx, x: number, y: number) {
  const r = (color: string, dx: number, dy: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(x + dx, y + dy, w, h);
  };
  r('rgba(40,40,72,.22)', -18, -2, 40, 6);
  r('#5c3c28', -2, -18, 4, 19);
  r('#84603c', -2, -18, 1, 19);
  // Layers from the lowest up: centre, height over the foot, half width
  for (const [mid, up, half] of [[-2, 10, 25], [6, 17, 19], [-7, 23, 17], [3, 29, 15], [-1, 35, 9]]) {
    for (const [row, trim] of [[0, 7], [1, 3], [2, 1], [3, 0], [4, 1], [5, 4]]) {
      const w = half - trim;
      if (w <= 0) continue;
      r(row < 3 ? '#b4c454' : row < 5 ? '#849c40' : '#546c34', mid - w, row - up - 3, w * 2, 1);
      for (let i = -w + 1; i < w - 1; i += 3) if (hash(i + mid, row + up) > 0.5) r(row < 2 ? '#d0d870' : '#68843c', mid + i, row - up - 3, 2, 1);
    }
  }
  r('#2c5c38', 0, -5, 9, 6);
  r('#3c7844', 1, -7, 7, 5);
  r('#5c9450', 2, -7, 3, 2);
}

/** Tall dark cypress, on a footprint one tile wide and two high. */
export function drawCypress(c: Ctx, ox: number, oy: number) {
  for (let v = 0; v < 32; v++) {
    const half = Math.max(1, Math.round(7 * Math.sin((Math.PI * (v + 3)) / 40) ** 0.7 - (v < 8 ? (8 - v) * 0.5 : 0)));
    for (let u = -half; u < half; u++) {
      c.fillStyle = v > 29 ? '#5c3c28' : hash(u >> 1, v >> 1) > 0.7 ? '#386848' : u > half - 3 ? '#183828' : u < 2 - half ? '#2c5c40' : '#245038';
      c.fillRect(ox + 8 + u, oy + v, 1, 1);
    }
  }
}
