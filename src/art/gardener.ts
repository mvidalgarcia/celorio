/**
 * The house of the gardener, on Camín Ería de Vega: its wall with an iron fence between granite pillars, and its garden,
 * the best kept of the village. Also the two things across the street: the stone pine and the house with deep eaves.
 */
import type { Building } from '../core/map.ts';
import { hash } from '../core/route.ts';
import { CAR, drawCar } from './cars.ts';
import { hipped } from './indiana.ts';

type Ctx = CanvasRenderingContext2D;
export type Rect = (color: string, x: number, y: number, w: number, h: number) => void;

const C = {
  white: '#f8f8f4', shade: '#d4d4d4', shadeDark: '#a8a8b0', line: '#50342c', dark: '#3c3438', shadow: 'rgba(40,40,72,.25)',
  tile: '#d06c48', tileLight: '#ec9068', tileDark: '#a04830', ridge: '#f4b090',
  brick: '#b85844', brickLight: '#d88470', brickDark: '#883c30', wood: '#94582c', woodLight: '#bc7c44', woodDark: '#5c3420',
  glass: '#4c6484', glassLight: '#a8d0e8', curtain: '#f0ece0', floor: '#d8b898', floorDark: '#b89474',
  granite: '#a8a09c', graniteLight: '#ccc4bc', graniteDark: '#78706c', mortar: '#d0c8b4', iron: '#24242c', ironLight: '#5c5c6c',
  leafDark: '#2c6838', leaf: '#489848', leafLight: '#78c058', soil: '#8c6444', soilDark: '#6c4830', clay: '#c46840', clayDark: '#8c4028',
  red: '#e03038', redLight: '#f87068', pink: '#f088a8', yellow: '#f8d848', orange: '#f09038',
};

export const painter = (c: Ctx, ox: number, oy: number): Rect => (color, x, y, w, h) => {
  if (w <= 0 || h <= 0) return;
  c.fillStyle = color;
  c.fillRect(ox + x, oy + y, w, h);
};

/** Trimmed round shrub, lit from the north-west. */
export function shrub(r: Rect, cx: number, cy: number, rx: number, ry: number, [dark, mid, light]: string[], seed = 0) {
  r(C.shadow, cx - rx + 1, cy + ry - 1, rx * 2, 3);
  for (let y = -ry; y <= ry; y++)
    for (let x = -rx; x <= rx; x++) {
      const away = (x / (rx + 0.3)) ** 2 + (y / (ry + 0.3)) ** 2;
      if (away > 1) continue;
      const lit = -x / rx * 0.5 - y / ry + (hash((cx + x) >> 1, ((cy + y) >> 1) + seed) - 0.5) * 0.9;
      r(away > 0.8 && lit < 0.3 ? dark : lit > 0.6 ? light : lit > -0.45 ? mid : dark, cx + x, cy + y, 1, 1);
    }
}
const GREEN = [C.leafDark, C.leaf, C.leafLight];

/** Flowers in bunches over green, all over a rectangle. */
export function blooms(r: Rect, x0: number, y0: number, w: number, h: number, colors: string[], seed: number) {
  r(C.leafDark, x0, y0 + 1, w, h);
  for (let y = 0; y < h; y += 2)
    for (let x = 0; x < w; x += 2) {
      const pick = hash(x + seed, y * 7 + seed);
      r(pick < 0.42 ? colors[Math.floor((x + seed) / 9) % colors.length] : pick < 0.75 ? C.leaf : C.leafLight, x0 + x, y0 + y + (x % 4 ? 0 : 1), Math.min(2, w - x), 2);
    }
}

/** Chimney of pink brick with its little tiled roof. */
function chimney(r: Rect, x: number, y: number) {
  r(C.shadow, x + 12, y + 10, 5, 18);
  r(C.brickLight, x, y + 4, 12, 22);
  r(C.brick, x + 8, y + 4, 4, 22);
  for (let k = 8; k < 26; k += 4) r(C.brick, x, y + k, 12, 1);
  r(C.dark, x + 1, y + 3, 10, 3);
  r(C.tileDark, x - 2, y + 1, 16, 2);
  r(C.tileLight, x - 1, y - 1, 14, 2);
}

/** Designed for 13×11 tiles. The porch is on the left and the living room stands out on the right. */
export function drawGardenHouse(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  hipped(r, 0, 208, 8, 122, 62);
  // The roof of the part that stands out
  for (let y = 64; y < 132; y++) {
    const half = Math.round(((y - 64) / 68) * 50);
    r(C.tile, 158 - half, y, half * 2, 1);
    if (y % 4 === 0) for (let x = -half + ((y >> 2) % 2) * 3; x < half - 3; x += 6) r(C.tileDark, 158 + x, y, 4, 1);
    if (y % 4 === 2) for (let x = -half + 2; x < half - 3; x += 6) r(C.tileLight, 158 + x, y, 2, 1);
    r(C.ridge, 158 - half, y, 2, 1);
    r(C.ridge, 156 + half, y, 2, 1);
  }
  chimney(r, 142, 34);
  chimney(r, 58, 52);

  // Porch, in the shade
  r(C.white, 3, 122, 108, 54);
  r(C.shadeDark, 8, 130, 103, 36);
  r(C.shade, 8, 138, 103, 28);
  r('#8c8c98', 8, 130, 103, 6);
  r(C.woodDark, 95, 138, 16, 28);
  r(C.wood, 97, 140, 12, 26);
  r(C.woodLight, 98, 142, 4, 9);
  r(C.woodLight, 104, 142, 4, 9);
  r(C.yellow, 106, 154, 2, 2);
  for (const x of [18, 62]) {
    r(C.woodDark, x, 138, 24, 24);
    r(C.glass, x + 2, 140, 9, 22);
    r(C.glass, x + 13, 140, 9, 22);
    r(C.glassLight, x + 3, 141, 3, 9);
    r(C.glassLight, x + 14, 141, 3, 9);
  }
  r(C.floor, 0, 164, 114, 12);
  for (let x = 0; x < 114; x += 8) r(C.floorDark, x, 164, 1, 12);
  r(C.floorDark, 0, 170, 114, 1);
  r(C.floorDark, 0, 175, 114, 1);
  // Table of the porch
  r(C.shadow, 24, 168, 26, 4);
  r(C.woodDark, 26, 160, 2, 9);
  r(C.woodDark, 44, 160, 2, 9);
  r(C.woodLight, 23, 157, 26, 4);
  for (const x of [4, 52]) {
    r(C.white, x, 124, 7, 48);
    r(C.shade, x + 5, 126, 2, 46);
  }
  r(C.woodDark, 0, 121, 114, 3);

  // Living room, with its wide wooden window over the geraniums
  r(C.white, 112, 132, 92, 44);
  r(C.shade, 200, 132, 4, 44);
  r(C.shade, 112, 132, 92, 4);
  r(C.granite, 112, 173, 92, 3);
  r(C.woodDark, 107, 130, 101, 3);
  r(C.dark, 113, 133, 2, 43);
  r(C.woodDark, 125, 139, 62, 24);
  r(C.woodLight, 125, 139, 62, 1);
  for (let i = 0; i < 4; i++) {
    r(C.wood, 126 + i * 15, 140, 14, 21);
    r(C.glass, 128 + i * 15, 142, 11, 18);
    r(C.curtain, 128 + i * 15, 142, i % 2 ? 4 : 5, 18);
    r(C.glassLight, 135 + i * 15, 143, 2, 7);
  }
  blooms(r, 124, 162, 64, 6, [C.red, C.redLight, C.red], 3);
  // Climbing plant on the corner
  shrub(r, 200, 158, 8, 17, GREEN, 2);
}

/** Designed for 5×17 tiles: a long tiled roof, with the porch and the firewood on the side of the garden. */
export function drawGardenAnnex(c: Ctx, b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  const H = b.rows.length * 16;
  const EAVES = H - 26;
  // Under the eaves, along the garden
  r('#8c8478', 62, 10, 16, H - 12);
  r(C.shade, 62, 10, 5, H - 12);
  for (let y = 74; y < 166; y += 4)
    for (let x = 67; x < 76; x += 4) {
      r(C.woodDark, x, y, 4, 4);
      r(hash(x, y) > 0.5 ? '#d8b080' : '#b88c5c', x, y, 3, 3);
    }
  for (let y = 20; y < EAVES; y += 48) {
    r(C.woodDark, 74, y, 4, 12);
    r(C.wood, 74, y, 2, 12);
  }
  // Roof: the ridge runs from north to south
  for (let y = 0; y < EAVES; y++) {
    const from = y < 26 ? y : y > EAVES - 30 ? EAVES - y : 30;
    const end = Math.max(0, 32 - from);
    for (let x = 0; x < 66; x++) {
      const [west, east] = [x < 32 - end, x >= 34 + end];
      const course = (west || east ? x : y) % 5 === 0;
      const gap = ((west || east ? y : x) + Math.floor((west || east ? x : y) / 5) * 3) % 6 < 2;
      const [body, mark] = west ? [C.tileLight, C.tile] : east ? [C.tile, C.tileDark] : y < 40 ? [C.tileDark, C.line] : [C.tile, C.tileLight];
      r(course && !gap ? mark : body, x, y, 1, 1);
    }
    r(C.ridge, 32 - end, y, 2, 1);
    r(C.ridge, 32 + end, y, 2, 1);
  }
  r(C.shadow, 66, 4, 3, EAVES - 2);
  // End wall, on the street
  r(C.white, 2, EAVES, 64, 26);
  r(C.shade, 62, EAVES, 4, 26);
  r(C.woodDark, 0, EAVES, 68, 3);
  r(C.shade, 2, EAVES + 3, 64, 2);
  r(C.granite, 2, H - 4, 64, 4);
  // The wooden garage door, with a small door cut in it
  r(C.woodDark, 24, EAVES + 6, 26, 20);
  r(C.wood, 25, EAVES + 7, 24, 19);
  r(C.woodDark, 30, EAVES + 10, 10, 16);
  r(C.wood, 31, EAVES + 11, 8, 15);
}

/** Pillar of granite blocks under a wide cap, standing on y = 48. */
function pillar(r: Rect, x: number, w: number, top: number, lantern: boolean) {
  r(C.shadow, x + w, top + 8, 2, 48 - top - 8);
  r(C.granite, x, top + 4, w, 44 - top);
  for (let y = top + 6, k = 0; y < 48; y += 7, k++) {
    r(C.graniteDark, x, y + 6, w, 1);
    r(C.graniteDark, x + (k % 2 ? 4 : w - 5), y, 1, 6);
    r('#b8a49c', x + (k % 2 ? 5 : 1), y + 1, 4, 4);
  }
  r(C.graniteDark, x + w - 2, top + 5, 2, 43 - top);
  r(C.graniteLight, x + 2, top, w - 4, 3);
  r(C.graniteLight, x - 1, top + 3, w + 2, 2);
  r(C.graniteDark, x - 1, top + 5, w + 2, 1);
  if (!lantern) return;
  const at = x + w / 2;
  r(C.iron, at - 2, top - 2, 4, 2);
  r('#e4e8ec', at - 3, top - 8, 6, 6);
  r('#fcf4d0', at - 2, top - 8, 2, 6);
  r(C.iron, at - 4, top - 9, 1, 6);
  r(C.iron, at + 3, top - 9, 1, 6);
  r(C.iron, at - 4, top - 10, 8, 2);
  r(C.iron, at - 1, top - 12, 2, 2);
}

/** Masonry of grey stones, each of its own size. */
function stones(r: Rect, x0: number, y0: number, w: number, h: number, seed: number) {
  r(C.mortar, x0, y0, w, h);
  for (let row = 0; row * 4 < h; row++)
    for (let x = -Math.floor(hash(row, seed) * 6); x < w; ) {
      const wide = 4 + Math.floor(hash(x + 50, row + seed) * 5);
      const [from, to] = [Math.max(0, x), Math.min(w, x + wide)];
      const tone = Math.floor(hash(x + 9, row * 3 + seed) * 4);
      r(['#98948c', '#aca69c', '#88847c', '#b8b0a4'][tone], x0 + from, y0 + row * 4, to - from, Math.min(3, h - row * 4));
      r(C.graniteDark, x0 + from, y0 + row * 4 + 2, to - from, row * 4 + 3 > h ? 0 : 1);
      x += wide + 1;
    }
}

/** A leaf of the car gate, open, almost edge on. */
function openLeaf(r: Rect, x: number, rise: 1 | -1) {
  for (let i = 0; i < 5; i++) {
    const top = 14 + (rise > 0 ? 4 - i : i) * 2;
    if (i % 2 === 0) r(C.iron, x + i, top, 1, 47 - top);
    r(C.iron, x + i, top, 1, 2);
  }
  for (const y of [32, 45]) r(C.iron, x, y, 5, 1);
}

/** What closes the garden on the street, 3 tiles high: the long fence, the pillar between both gates, or the end beyond the ramp. */
export function drawIronFence(c: Ctx, b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  const W = b.rows[0].length * 16;
  if (W === 16) {
    pillar(r, 0, 11, 13, true);
    return openLeaf(r, 11, 1);
  }
  if (W < 100) {
    // The old wall goes on from here, whitewashed on top
    r(C.shadow, 16, 47, W - 16, 1);
    stones(r, 14, 26, W - 14, 21, 5);
    r(C.white, 14, 23, W - 14, 4);
    r(C.shade, 14, 27, W - 14, 1);
    openLeaf(r, 0, -1);
    return pillar(r, 5, 11, 13, false);
  }
  stones(r, 0, 34, W, 13, 1);
  r(C.shadow, 0, 47, W, 1);
  r(C.graniteLight, 0, 30, W, 2);
  r(C.granite, 0, 32, W, 2);
  r(C.graniteDark, 0, 34, W, 1);
  const SPANS = 6;
  const pitch = (W - 12) / SPANS;
  for (let s = 0; s < SPANS; s++) {
    const from = Math.round(s * pitch) + 12;
    const to = Math.round((s + 1) * pitch);
    const mid = (from + to) / 2;
    const arch = (x: number) => 21 - Math.round(7 * Math.sin((Math.PI * (x - from)) / (to - from)));
    for (let x = from; x < to; x++) r(C.iron, x, arch(x), 1, 2);
    r(C.iron, from, 28, to - from, 1);
    for (let x = from + 3, k = 0; x < to - 1; x += 4, k++) {
      const top = arch(x);
      r(C.iron, x, top, 1, 30 - top);
      r(C.ironLight, x, top + 5, 1, 2);
      if (k % 2) continue;
      // Spearhead
      r(C.iron, x, top - 5, 1, 5);
      r(C.iron, x - 1, top - 3, 3, 1);
    }
    // Scrolls, one against the other
    for (const side of [-1, 1]) {
      const at = Math.floor(mid) + (side > 0 ? 1 : -1);
      for (const [dx, dy] of [[1, 17], [2, 17], [3, 18], [3, 19], [2, 20], [1, 20], [0, 21], [0, 22], [1, 23], [2, 23], [3, 24], [3, 25], [2, 26], [1, 26]]) r(C.iron, at + dx * side, dy, 1, 1);
    }
  }
  for (let s = 0; s < SPANS; s++) pillar(r, Math.round(s * pitch), 11, 14, false);
  pillar(r, W - 13, 13, 13, true);
  // Letter box
  r(C.iron, W - 9, 23, 9, 9);
  r(C.ironLight, W - 9, 23, 9, 2);
  r('#9098a8', W - 7, 27, 5, 1);
}

/** Stone well under an arch, 2×3 tiles. */
export function drawWell(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  r(C.shadow, 3, 42, 28, 5);
  for (let x = -11; x < 11; x++) {
    const top = 20 - Math.round(Math.sqrt(121 - x * x) * 1.25);
    const inner = Math.abs(x + 0.5) < 7 ? 20 - Math.round(Math.sqrt(49 - (x + 0.5) ** 2) * 1.25) : 30;
    r(x > 6 ? C.graniteDark : (x + 20) % 4 ? C.granite : C.graniteLight, 16 + x, top, 1, inner - top);
    r(C.graniteLight, 16 + x, top, 1, 1);
  }
  r(C.iron, 15, 12, 2, 5);
  r(C.iron, 13, 15, 6, 2);
  r(C.ironLight, 16, 17, 1, 10);
  stones(r, 4, 32, 24, 13, 7);
  r(C.graniteDark, 25, 32, 3, 13);
  r(C.graniteLight, 3, 28, 26, 4);
  r(C.dark, 8, 29, 16, 2);
  r(C.graniteDark, 3, 32, 26, 1);
}

/** Vine over a wooden frame, beside the porch: 3×4 tiles. */
export function drawPergola(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  r(C.shadow, 2, 42, 46, 20);
  for (const x of [4, 41]) {
    r(C.woodDark, x, 26, 4, 35);
    r(C.wood, x, 26, 2, 35);
  }
  blooms(r, 10, 54, 28, 6, [C.red, C.pink], 5);
  for (const [x, y, rx, ry] of [[14, 12, 13, 10], [34, 13, 13, 11], [11, 24, 10, 8], [25, 23, 13, 9], [39, 25, 8, 8]]) shrub(r, x, y, rx, ry, [C.leafDark, '#58a840', '#98d058'], x);
}

/** Bed of flowers, as big as it comes. */
export function drawFlowerBed(c: Ctx, b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  const [W, H] = [b.rows[0].length * 16, b.rows.length * 16];
  r(C.soilDark, 1, 3, W - 2, H - 4);
  blooms(r, 2, 2, W - 4, H - 6, [C.red, C.pink, C.white, C.red, C.yellow], b.x);
}

export function drawFlowerPot(c: Ctx, b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  r(C.shadow, 4, 13, 10, 2);
  r(C.clay, 4, 8, 8, 6);
  r(C.clayDark, 10, 8, 2, 6);
  r('#e08c60', 3, 7, 10, 2);
  blooms(r, 3, 1, 10, 6, [[C.orange, C.red], [C.pink, C.white], [C.red, C.redLight]][b.x % 3], b.x);
}

/** Vegetables in rows, some of them on canes. */
export function drawCrops(c: Ctx, b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  const [W, H] = [b.rows[0].length * 16, b.rows.length * 16];
  r(C.soil, 1, 1, W - 2, H - 2);
  for (let y = 10, row = 0; y < H; y += 12, row++) {
    r(C.soilDark, 2, y + 1, W - 4, 3);
    for (let x = 4; x < W - 6; x += 7) {
      const tall = (row + b.y) % 2 === 0;
      if (tall) r('#d8b070', x + 2, y - 10, 1, 12);
      const h = tall ? 9 : 5;
      r(C.leafDark, x, y - h + 2, 5, h);
      r(C.leaf, x, y - h + 1, 4, h - 2);
      r(C.leafLight, x + 1, y - h + 1, 2, 2);
      if (tall && hash(x, y) > 0.7) r(C.yellow, x + 3, y - 4, 2, 2);
    }
  }
}

const bush = (colors: string[], dots?: string) => (c: Ctx, b: Building, ox: number, oy: number) => {
  const r = painter(c, ox, oy);
  const [W, H] = [b.rows[0].length * 16, b.rows.length * 16];
  const [rx, ry] = [Math.min(W / 2 - 2, 16), Math.min(H / 2 - 2, 14)];
  const [nx, ny] = [Math.round(W / (rx * 2 + 4)), Math.round(H / (ry * 2 + 4))];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) shrub(r, Math.round((W * (i + 0.5)) / nx), Math.round((H * (j + 0.5)) / ny), rx, ry, colors, b.x + j);
  if (dots) for (let i = 0; i < W * H / 50; i++) {
    const [a, d] = [hash(i, b.x) * 6.3, Math.sqrt(hash(i, b.y)) * 0.85];
    r(dots, Math.round(W / 2 + Math.cos(a) * rx * d) - 2, Math.round(H / 2 + Math.sin(a) * ry * d) - 1, 4, 3);
  }
};
export const drawBush = bush(GREEN);
export const drawRedBush = bush(['#642030', '#98343c', '#c05850']);
export const drawWhiteBush = bush(GREEN, '#fcfcf0');

/** Creeping juniper that hangs over the rocks beside the ramp, 3×2 tiles. */
export function drawJuniper(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  r(C.shadow, 2, 27, 46, 4);
  for (let i = 0; i < 6; i++) {
    r(C.graniteDark, 1 + i * 8, 21 + (i % 2), 8, 8);
    r(i % 2 ? '#c0a890' : C.graniteLight, 1 + i * 8, 20 + (i % 2), 7, 6);
  }
  for (const [x, y, rx, ry] of [[14, 11, 13, 9], [33, 10, 13, 9], [24, 15, 16, 8]]) shrub(r, x, y, rx, ry, ['#2c5c48', '#4c8868', '#78b088'], x);
}

/** The black van on the ramp, seen from behind. */
export function drawGardenVan(c: Ctx, b: Building, ox: number, oy: number, tile: number) {
  drawCar(c, ox + (b.rows[0].length * tile - CAR.width) / 2, oy + (b.rows.length * tile - CAR.height) / 2, 'up', { body: '#34363e', light: '#585c68', dark: '#1c1e24', van: true, stripe: '#34363e' });
}

// ---------- Across the street ----------

/** Window of the house with deep eaves, with bricks that stick out around its top. */
function brickWindow(r: Rect, x: number, y: number, w: number, h: number) {
  r(C.dark, x, y, w, h);
  r(C.glass, x + 1, y + 1, w - 2, h - 2);
  r(C.glassLight, x + 2, y + 2, 3, h - 6);
  r(C.dark, x + w / 2 - 1, y, 1, h);
  r(C.brick, x - 3, y - 3, w + 6, 2);
  for (let i = -3; i < w + 3; i += 4) r(C.brick, x + i, y - 5, 2, 2);
  for (const at of [x - 3, x + w + 1]) for (const dy of [0, 4]) r(C.brick, at, y + dy, 2, 2);
  r(C.shade, x - 1, y + h, w + 2, 1);
}

/** Designed for 8×7 tiles: the upper floor, smaller, comes out of the roof of the lower one. */
export function drawEavesHouse(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  const eaves = (x: number, y: number, w: number) => {
    r('#48302c', x, y, w, 4);
    for (let i = x + 2; i < x + w - 2; i += 6) r('#785044', i, y + 1, 3, 2);
    r(C.shadow, x + 4, y + 4, w - 8, 3);
  };
  // Lower floor
  hipped(r, 0, 128, 34, 82, 34);
  r(C.white, 8, 84, 112, 28);
  r(C.shade, 116, 84, 4, 28);
  eaves(0, 81, 128);
  r(C.shade, 8, 109, 112, 3);
  r(C.woodDark, 47, 89, 18, 23);
  r(C.wood, 49, 91, 14, 21);
  r(C.woodLight, 51, 93, 4, 8);
  r(C.woodLight, 57, 93, 4, 8);
  brickWindow(r, 18, 93, 18, 12);
  brickWindow(r, 82, 93, 22, 12);
  // Upper floor
  r(C.white, 20, 34, 84, 30);
  r(C.shade, 100, 34, 4, 30);
  brickWindow(r, 32, 45, 14, 13);
  brickWindow(r, 68, 45, 20, 13);
  r(C.shadow, 20, 64, 88, 2);
  hipped(r, 8, 110, 6, 34, 34);
  eaves(8, 33, 110);
  // Chimney of brick and aerial
  r(C.shadow, 91, 12, 4, 12);
  r(C.brick, 82, 2, 9, 20);
  r(C.brickDark, 88, 2, 3, 20);
  for (let y = 5; y < 21; y += 3) r(C.brickLight, 82, y, 6, 1);
  r(C.dark, 81, 0, 11, 2);
  r('#70747c', 46, 0, 1, 16);
  r('#70747c', 40, 2, 13, 1);
  for (const x of [41, 45, 49]) r('#70747c', x, 0, 1, 5);
}

/** Screen of green heather on a low white wall. */
export function drawGreenFence(c: Ctx, b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  const W = b.rows[0].length * 16;
  r('#1c5040', 0, 0, W, 12);
  for (let x = 0; x < W; x++) {
    const pick = hash(x, b.y);
    if (pick > 0.35) r(pick > 0.8 ? '#3c8460' : '#286850', x, Math.floor(hash(x, 9) * 3), 1, 11);
  }
  for (let x = 0; x < W; x += 32) r('#14382c', x, 0, 1, 12);
  r(C.white, 0, 11, W, 4);
  r(C.shade, 0, 14, W, 1);
  r(C.shadow, 0, 15, W, 1);
}

/** Old wall of red brick with a wire mesh on top. */
export function drawBrickWall(c: Ctx, b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  const W = b.rows[0].length * 16;
  r(C.shadow, 0, 14, W, 2);
  r('#c8b4a0', 0, 7, W, 7);
  for (let y = 7, row = 0; y < 14; y += 3, row++)
    for (let x = row % 2 ? -3 : 0; x < W; x += 7) r(hash(x, y) > 0.5 ? '#a85c48' : '#b87058', Math.max(0, x), y, Math.min(6, W - Math.max(0, x)), 2);
  r('#8c4838', 0, 6, W, 1);
  for (let x = 0; x < W; x += 3) r('#787c80', x, 0, 1, 6);
  for (const y of [0, 3]) r('#90949c', 0, y, W, 1);
}

/** What is left standing of an old rendered wall, overgrown with ivy at one end. */
export function drawRuinWall(c: Ctx, b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  const [W, H] = [b.rows[0].length * 16, b.rows.length * 16];
  r(C.shadow, 2, H - 3, W, 3);
  r('#a8a090', 0, H - 20, W, 18);
  for (let i = 0; i < W / 2; i++) r(i % 4 ? '#8c8476' : '#a46c58', Math.floor(hash(i, b.x) * (W - 5)), H - 17 + Math.floor(hash(b.y, i) * 13), 4, 2);
  r('#c4bcac', 0, H - 22, W, 3);
  for (let i = 0; i < 80; i++) {
    const x = Math.floor(hash(i, 5) * 22);
    const y = H - 30 + Math.floor(hash(6, i) * (x < 12 ? 26 : 12));
    r(i % 3 ? '#2c6438' : '#54984c', x, y, 4, 3);
  }
}

/** Pixels of the stone pine; its trunk stands on the middle of the bottom edge of its tile. */
export const STONE_PINE = { width: 184, height: 212, foot: 92 };

/** Its foot, among dry needles. */
export function drawStonePineBase(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  r('#a89060', 1, 9, 14, 5);
  r(C.shadow, 2, 11, 13, 4);
}

/** A tall crooked trunk under a crown as wide and flat as a parasol. */
export function drawStonePine(c: Ctx) {
  const r = painter(c, 0, 0);
  const limb = (path: number[][]) => {
    for (let i = 1; i < path.length; i++) {
      const [[x0, y0, w0], [x1, y1, w1]] = [path[i - 1], path[i]];
      for (let y = y0; y > y1; y--) {
        const up = (y0 - y) / (y0 - y1);
        const w = Math.round(w0 + (w1 - w0) * up);
        const x = Math.round(x0 + (x1 - x0) * up - w / 2);
        r('#48302c', x - 1, y, w + 2, 1);
        r('#8c5c48', x, y, w, 1);
        r('#b88468', x, y, Math.ceil(w / 3), 1);
        r('#64403c', x + w - Math.floor(w / 4), y, Math.floor(w / 4), 1);
        if (w > 6 && hash(x, y) > 0.6) r('#64403c', x + 1 + Math.floor(hash(y, 3) * (w - 3)), y, 2, 1);
      }
    }
  };
  const [cx, cy] = [92, 68];
  const leaves = (low: boolean) => {
    for (let y = 2; y < 112; y++)
      for (let x = 0; x < 184; x++) {
        const [dx, dy] = [(x - cx) / 88, (y - cy) / (y < cy ? 58 : 32)];
        const angle = Math.atan2(dy, dx);
        const edge = 0.95 + Math.sin(angle * 17) * 0.025 + Math.sin(angle * 29 + 1) * 0.02;
        const away = Math.hypot(dx, dy);
        if (away > edge || low !== (dy > 0.42 + 0.2 * Math.sin(x / 9))) continue;
        // Bunches of needles, each with its own light on top
        const row = Math.floor((y + 3 * Math.sin(x / 7)) / 9);
        const [u, v] = [((x + row * 7) % 15) / 15 - 0.5, ((y + 3 * Math.sin(x / 7)) % 9) / 9 - 0.5];
        const lit = -dy * 0.75 - dx * 0.3 - v * 0.55 - Math.abs(u) * 0.3 + (hash(x >> 1, y) - 0.5) * 0.6;
        r(away > edge - 0.03 && lit < 0.4 ? '#183c28' : lit > 0.72 ? '#80ac4c' : lit > 0.25 ? '#50843c' : lit > -0.35 ? '#346434' : '#204828', x, y, 1, 1);
      }
  };
  leaves(true);
  limb([[92, 209, 15], [87, 176, 12], [97, 156, 12], [88, 130, 10], [91, 108, 9]]);
  limb([[90, 116, 6], [58, 88, 4], [34, 72, 2]]);
  limb([[92, 114, 6], [122, 86, 4], [150, 70, 2]]);
  limb([[91, 110, 7], [84, 84, 4], [72, 62, 2]]);
  limb([[92, 110, 6], [104, 80, 4], [112, 60, 2]]);
  leaves(false);
  r('#48302c', 82, 209, 20, 1);
}

/** Its shadow on the street and around it. */
export function drawStonePineShade(c: Ctx) {
  for (let y = 0; y < 90; y++)
    for (let x = 0; x < 184; x++) if (Math.hypot((x - 92) / 88, (y - 45) / 42) < 0.95 + Math.sin(x / 5 + y) * 0.03 && hash(x >> 2, y >> 1) < 0.95) c.fillRect(x, y, 1, 1);
}
