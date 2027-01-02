/** The houses, ways, hedges and trees around the teardrop of El Bosque, each at its real angle. */
import type { Building, Gardens, MapData } from '../core/map.ts';

type Ctx = CanvasRenderingContext2D;
type Pt = [number, number];
/** Something taller than a character: where its picture goes, in pixels of the map, and how far forward. */
export type Standing = { x: number; y: number; width: number; height: number; depth: number; draw: (c: Ctx) => void };

const TILE = 16;
/** Height of the walls and of the ridge over them. */
const H = 30;
const RISE = 13;

const toSegment = (x: number, y: number, a: Pt, b: Pt) => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
};

const disc = (c: Ctx, x: number, y: number, r: number, color: string) => {
  c.fillStyle = color;
  for (let v = -r; v <= r; v++) {
    const k = Math.round(Math.sqrt(r * r - v * v));
    c.fillRect(Math.round(x) - k, Math.round(y) + v, 2 * k, 1);
  }
};

/** The ways and hedges that cross one cell. */
export function drawGarden(c: Ctx, { ways, bushes }: Gardens, terrain: string, x: number, y: number, px: number, py: number) {
  if (terrain === 'g' || terrain === 'J') {
    const near = ways.flatMap((w) => w.points.slice(1).map((to, i) => ({ a: w.points[i], b: to, half: w.wide / 2 })).filter((s) => toSegment(x + 0.5, y + 0.5, s.a, s.b) < s.half + 1));
    if (near.length)
      for (let v = 0; v < TILE; v++)
        for (let u = 0; u < TILE; u++) {
          const [mx, my] = [x + (u + 0.5) / TILE, y + (v + 0.5) / TILE];
          const inside = Math.max(...near.map((s) => s.half - toSegment(mx, my, s.a, s.b))) * TILE;
          if (inside < -1.5) continue;
          c.fillStyle = inside < 0 ? '#8c8478' : (u * 7 + v * 13 + x * 5 + y * 3) % 23 === 0 ? '#c8b898' : '#dccdb0';
          c.fillRect(px + u, py + v, 1, 1);
        }
  }
  const here = bushes.filter(([bx, by]) => bx > x - 0.5 && bx < x + 1.5 && by > y - 0.5 && by < y + 2).sort((a, z) => a[1] - z[1]);
  if (!here.length) return;
  c.save();
  c.beginPath();
  c.rect(px, py, TILE, TILE);
  c.clip();
  for (const [bx, by, red] of here) {
    const [u, v] = [px + Math.round((bx - x) * TILE), py + Math.round((by - y) * TILE)];
    c.fillStyle = 'rgba(40,40,72,.22)';
    c.fillRect(u - 2, v, 9, 4);
    disc(c, u, v - 3, 5, '#245c38');
    disc(c, u, v - 7, 5, red ? '#8c4434' : '#347444');
    disc(c, u - 1, v - 9, 2, red ? '#a8604c' : '#4c9450');
  }
  c.restore();
}

function tree([x, y, r]: [number, number, number]): Standing {
  const [left, top] = [Math.round(x * TILE) - r - 6, Math.round(y * TILE) - 2 * r - 4];
  return {
    x: left, y: top, width: 2 * r + 14, height: 3 * r + 12, depth: 1 + Math.floor(y + r / 32),
    draw: (c) => {
      const [u, v] = [r + 6, 2 * r + 4];
      disc(c, u + 4, v + r / 2, Math.round(r * 0.7), 'rgba(40,40,72,.22)');
      c.fillStyle = '#5c3c28';
      c.fillRect(u - 2, v - r / 2, 4, r);
      disc(c, u, v - r, r, '#2c6440');
      disc(c, u - 2, v - r - 2, Math.round(r * 0.75), '#3c7c48');
      disc(c, u - r / 3, v - r - r / 3, Math.round(r * 0.35), '#5ca458');
    },
  };
}

function inside(p: Pt[], x: number, y: number) {
  let odd = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) odd = !odd;
  return odd;
}

/** A house, or a pair under one roof, looking at `goal`. */
function house(b: Building, goal: Pt): Standing {
  const world = b.outlines!.map((ring) => ring.map(([x, y]): Pt => [(b.x + x) * TILE, (b.y + y) * TILE]));
  const xs = world.flat().map((p) => p[0]);
  const ys = world.flat().map((p) => p[1]);
  const left = Math.floor(Math.min(...xs)) - 2;
  const top = Math.floor(Math.min(...ys)) - H - RISE - 2;
  return {
    x: left, y: top, width: Math.ceil(Math.max(...xs)) - left + 8, height: Math.ceil(Math.max(...ys)) - top + 8, depth: 0.5 + b.y + b.rows.length - 1,
    draw: (g) => paintHouse(g, world.map((ring) => ring.map(([x, y]): Pt => [x - left, y - top])), [goal[0] - left, goal[1] - top]),
  };
}

function paintHouse(g: Ctx, polys: Pt[][], goal: Pt) {
  const fill = (p: Pt[], color: string | ((x: number, y: number) => string)) => {
    const xs = p.map((q) => q[0]);
    const ys = p.map((q) => q[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++)
      for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++)
        if (inside(p, x + 0.5, y + 0.5)) {
          g.fillStyle = typeof color === 'function' ? color(x, y) : color;
          g.fillRect(x, y, 1, 1);
        }
  };
  const line = (a: Pt, b: Pt, color: string, w = 1) => {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]));
    g.fillStyle = color;
    for (let i = 0; i <= n; i++) g.fillRect(Math.round(a[0] + ((b[0] - a[0]) * i) / (n || 1)), Math.round(a[1] + ((b[1] - a[1]) * i) / (n || 1)), w, w);
  };
  const pts = polys.flat();
  let sx = 0, sy = 0;
  for (const p of polys) p.forEach((a, i) => { const b = p[(i + 1) % p.length]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); const t = Math.atan2(b[1] - a[1], b[0] - a[0]) * 4; sx += Math.cos(t) * l; sy += Math.sin(t) * l; });
  let ang = Math.atan2(sy, sx) / 4;
  const span = (a: number) => { const s = pts.map(([x, y]) => x * Math.cos(a) + y * Math.sin(a)); return [Math.min(...s), Math.max(...s)]; };
  const size = (a: number) => span(a)[1] - span(a)[0];
  if (size(ang) < size(ang + Math.PI / 2)) ang += Math.PI / 2;
  const n = [-Math.sin(ang), Math.cos(ang)];
  const [lo, hi] = span(ang + Math.PI / 2);
  const mid = (lo + hi) / 2, half = (hi - lo) / 2;
  const across = ([x, y]: Pt) => x * n[0] + y * n[1] - mid;
  const height = (p: Pt) => H + RISE * Math.max(0, 1 - Math.abs(across(p)) / half);
  const up = (p: Pt): Pt => [p[0], p[1] - height(p)];
  const cut = (p: Pt[]) => p.flatMap((a, i): Pt[] => { const b = p[(i + 1) % p.length]; const u = across(a), v = across(b); return u * v < 0 ? [a, [a[0] + ((b[0] - a[0]) * u) / (u - v), a[1] + ((b[1] - a[1]) * u) / (u - v)]] : [a]; });
  const cuts = polys.map(cut);
  for (const p of cuts) fill(p.map(([x, y]): Pt => [x + 5, y + 4]), 'rgba(40,40,72,.22)');
  const walls: { a: Pt; b: Pt; l: number; m: Pt; out: Pt; facing: number }[] = [];
  for (const p of cuts) {
    const flip = inside(p, (p[0][0] + p[1][0]) / 2 + (p[1][1] - p[0][1]) * 0.01, (p[0][1] + p[1][1]) / 2 - (p[1][0] - p[0][0]) * 0.01) ? -1 : 1;
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 1) return;
      const m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const out: Pt = [(flip * (b[1] - a[1])) / l, (-flip * (b[0] - a[0])) / l];
      if (cuts.some((q) => q !== p && inside(q, m[0] + out[0] * 3, m[1] + out[1] * 3))) return;
      const to = [goal[0] - m[0], goal[1] - m[1]];
      walls.push({ a, b, l, m, out, facing: (out[0] * to[0] + out[1] * to[1]) / Math.hypot(...to) });
    });
  }
  const front = walls.filter((w) => w.l > 28).sort((a, b) => b.facing * Math.sqrt(b.l) - a.facing * Math.sqrt(a.l))[0];
  for (const w of walls.filter((w) => w.out[1] > 0.06).sort((a, b) => a.m[1] - b.m[1])) {
    const [a, b] = w.a[0] < w.b[0] ? [w.a, w.b] : [w.b, w.a];
    const at2 = (t: number, z: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - z];
    const lit = w.out[0] < -0.4 ? '#fcfcf4' : w.out[0] > 0.4 ? '#d4d0c4' : '#ecece0';
    fill([a, b, up(b), up(a)], (x, y) => { const t = b[0] === a[0] ? 0 : (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t - y > H ? (x % 3 ? '#94643c' : '#70482c') : lit; });
    line(a, b, '#8c8880');
    const quad = (t0: number, t1: number, z0: number, z1: number, color: string) => fill([at2(t0, z0), at2(t1, z0), at2(t1, z1), at2(t0, z1)], color);
    const bays = Math.floor(w.l / 22);
    if (b[0] - a[0] < 10) continue;
    for (let i = 0; i < bays; i++) {
      const s = (i + 0.5) / bays, d = 5 / w.l;
      if (w === front && i === Math.floor(bays / 2)) { quad(s - d, s + d, 0, 13, '#8c542c'); quad(s - d * 0.2, s + d * 0.2, 6, 8, '#f8ecb0'); }
      else { quad(s - d, s + d, 4, 11, '#48587c'); quad(s - d, s + d, 9, 11, '#d8ccac'); }
      quad(s - d, s + d, 18, 26, '#48587c'); quad(s - d, s + d, 23, 26, '#d8ccac');
    }
    if (w === front) {
      for (let t = 0.08; t < 0.92; t += 4 / w.l) line(at2(t, 15), at2(t, 21), '#282830');
      line(at2(0.08, 21), at2(0.92, 21), '#282830'); line(at2(0.08, 15), at2(0.92, 15), '#b8b4a8', 2);
    }
  }
  for (const p of cuts) for (const side of [-1, 1]) {
    const part = p.filter((q) => across(q) * side >= -0.5);
    if (part.length < 3) continue;
    const roof = part.map(up);
    fill(roof, (x, y) => ((y + (x >> 2) * 2) % 5 === 0 ? (side < 0 ? '#6c7484' : '#545c6c') : side < 0 ? '#848c9c' : '#687080'));
    roof.forEach((a, i) => { const j = (i + 1) % roof.length; const ridge = Math.abs(across(part[i])) < 0.6 && Math.abs(across(part[j])) < 0.6; line(a, roof[j], ridge ? '#a8b0bc' : '#f4f0e4'); });
  }
}

/** Everything of the teardrop that stands taller than a character, from north to south. */
export function standing({ buildings, gardens, islands }: Pick<MapData, 'buildings' | 'gardens' | 'islands'>): Standing[] {
  const goal: Pt = [islands[0].bulb.x * TILE, islands[0].bulb.y * TILE];
  return [...buildings.filter((b) => b.outlines).map((b) => house(b, goal)), ...gardens.trees.map(tree)].sort((a, z) => a.depth - z.depth);
}
