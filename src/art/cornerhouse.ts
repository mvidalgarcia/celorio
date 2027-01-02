/**
 * The house on the corner of El Bosque: white, with a slate hipped roof over each floor, deep eaves, a porch with round
 * columns and boxes of geraniums on the balcony. Also what grows in its garden and its orchard.
 */
import type { Building } from '../core/map.ts';
import { hash } from '../core/route.ts';
import { blooms, painter, shrub, type Rect } from './gardener.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  white: '#fcfcf8', shade: '#dcdce0', shadeDark: '#a8acb8', shadow: 'rgba(40,40,72,.25)',
  slate: '#5c6070', slateLight: '#7c8090', slateDark: '#444858', ridge: '#9498a4',
  brick: '#b06850', brickLight: '#cc8c70', brickDark: '#844838', floor: '#c88c6c', floorDark: '#a06850',
  blind: '#645c58', blindDark: '#48403c', wood: '#7c4430', woodDark: '#50281c', woodLight: '#a06444',
  leafDark: '#2c6838', leaf: '#489848', leafLight: '#78c058', trunk: '#785840', trunkDark: '#503828',
  red: '#e03038', redLight: '#f87068', pink: '#f088a8', clay: '#d07c50', clayDark: '#a05838',
};

/** Slate roof on four sides, from its back edge at `top` to the eaves; the ridge is short. */
function slates(r: Rect, x0: number, w: number, top: number, eaves: number, hip: number) {
  const mid = Math.round(top + (eaves - top) * 0.36);
  for (let y = top; y < eaves; y++) {
    const from = Math.round(y < mid ? (hip * (y - top)) / (mid - top) : (hip * (eaves - y)) / (eaves - mid));
    r(C.slateLight, x0, y, from, 1);
    r(y < mid ? C.slateDark : C.slate, x0 + from, y, w - from * 2, 1);
    r(C.slateDark, x0 + w - from, y, from, 1);
    const row = y >> 2;
    if (y % 4 === 0) for (let x = (row % 2) * 3; x < w - 3; x += 6) {
      const side = x < from ? C.slate : x >= w - from ? '#383c4c' : y < mid ? '#383c4c' : C.slateDark;
      r(side, x0 + x, y, 5, 1);
      if (x > from && x < w - from - 5 && hash(x, row) > 0.8) r(C.slateLight, x0 + x, y + 1, 4, 2);
    }
    r(C.ridge, x0 + from, y, 2, 1);
    r(C.ridge, x0 + w - from - 2, y, 2, 1);
  }
  r(C.ridge, x0 + hip, mid - 1, w - hip * 2, 2);
}

/** Window with its brown blind down. */
function blind(r: Rect, x: number, y: number, w: number, h: number) {
  r(C.blindDark, x, y, w, h);
  for (let k = 1; k < h; k += 2) r(C.blind, x + 1, y + k, w - 2, 1);
  r(C.brick, x - 1, y + h, w + 2, 1);
}

/** Designed for 8×9 tiles. */
export function drawCornerHouse(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  // Roof of the ground floor, which goes all around
  slates(r, 0, 128, 0, 101, 46);
  // Upper floor
  r(C.shadow, 108, 46, 6, 40);
  r(C.shadow, 20, 84, 94, 4);
  r(C.white, 20, 48, 88, 36);
  r(C.shade, 104, 52, 4, 32);
  r(C.shadeDark, 20, 53, 88, 3);
  blind(r, 26, 59, 20, 15);
  blind(r, 82, 59, 20, 15);
  r(C.shade, 50, 56, 28, 28);
  blind(r, 55, 59, 18, 20);
  // Balcony, with its geraniums in clay boxes
  for (const x of [48, 65]) {
    blooms(r, x, 70, 15, 6, [C.red, C.redLight, C.red], x);
    r(C.clay, x, 76, 15, 7);
    r(C.clayDark, x, 81, 15, 2);
  }
  slates(r, 12, 104, 6, 48, 40);
  r(C.white, 11, 47, 106, 5);
  r(C.shade, 11, 51, 106, 2);
  // Brick chimney
  r(C.shadow, 41, 18, 5, 14);
  r(C.brickLight, 30, 8, 11, 22);
  r(C.brick, 37, 8, 4, 22);
  for (let k = 11; k < 30; k += 4) r(C.brickDark, 30, k, 11, 1);
  r(C.slateDark, 29, 5, 13, 3);

  // Porch, in the shade of its eaves
  r(C.shadeDark, 4, 104, 120, 30);
  r(C.shade, 4, 110, 120, 24);
  r(C.brickLight, 4, 129, 120, 5);
  for (let x = 6; x < 124; x += 7) r(C.brick, x, 129 + (x % 2) * 2, 4, 2);
  r(C.white, 0, 100, 128, 4);
  r(C.shadeDark, 0, 104, 128, 1);
  for (const x of [13, 91]) {
    blind(r, x, 110, 22, 21);
    r(C.white, x + 10, 110, 2, 21);
  }
  r(C.blindDark, 43, 109, 26, 25);
  r(C.woodDark, 47, 109, 18, 25);
  r(C.wood, 48, 110, 16, 24);
  for (const y of [112, 119, 126]) for (const x of [49, 57]) {
    r(C.woodDark, x, y, 6, 5);
    r(C.woodLight, x, y, 5, 1);
  }
  // Floor of baked tiles, with two steps in front of the door
  r(C.floor, 0, 134, 128, 7);
  for (let x = 4; x < 128; x += 8) r(C.floorDark, x, 134, 1, 7);
  r(C.brickDark, 0, 141, 128, 3);
  r(C.floor, 40, 138, 32, 3);
  r(C.brickLight, 38, 141, 36, 3);
  r(C.floorDark, 40, 140, 32, 1);
  for (const x of [3, 34, 74, 118]) {
    r(C.white, x, 104, 7, 33);
    r(C.shade, x + 5, 104, 2, 33);
    r(C.white, x - 1, 135, 9, 2);
  }
  // White boxes and pots with flowers
  for (const x of [12, 83, 100]) {
    blooms(r, x, 131, 15, 5, [C.red, C.pink], x);
    r(C.white, x, 136, 15, 5);
    r(C.shade, x, 140, 15, 1);
  }
}

/** Trunk, whitewashed at the foot if `lime`, and its shade on the grass. */
function trunk(r: Rect, x: number, y: number, h: number, lime: boolean) {
  r(C.shadow, x - 8, y + h - 2, 20, 4);
  r(C.trunk, x, y, 3, h);
  r(C.trunkDark, x + 2, y, 1, h);
  if (lime) r('#e4e0d4', x, y + h - 5, 3, 5);
}

/** Young leaves, with the sky showing between them. */
const FRESH = ['#3c7c38', '#68a844', '#a0d068'];

/** Fruit tree of the orchard, 2×2 tiles. */
export function drawFruitTree(c: Ctx, b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  const seed = b.x * 3 + b.y;
  trunk(r, 15, 18, 12, hash(seed, 2) > 0.4);
  const lean = Math.round(hash(seed, 1) * 4) - 2;
  for (const [x, y, rx, ry] of [[10, 13, 7, 7], [22, 13, 7, 7], [16 + lean, 8, 8, 7], [16, 16, 8, 5]]) shrub(r, x, y, rx, ry, FRESH, seed + x);
}

/** The widest one, a plum tree with its branches spread out, 3×2 tiles. */
export function drawPlumTree(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  trunk(r, 23, 16, 14, false);
  for (const [x, y, rx, ry] of [[9, 12, 8, 6], [38, 12, 8, 6], [17, 9, 10, 8], [31, 9, 10, 8], [24, 14, 12, 7]]) shrub(r, x, y, rx, ry, ['#4c7c30', '#80ac40', '#b8d464'], x);
}

/** Lemon tree full of fruit, 2×2 tiles. */
export function drawLemonTree(c: Ctx, b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  trunk(r, 15, 20, 10, false);
  shrub(r, 16, 13, 14, 12, [C.leafDark, C.leaf, C.leafLight], b.x);
  for (let i = 0; i < 22; i++) {
    const [a, d] = [hash(i, b.x) * 6.3, Math.sqrt(hash(i, b.y + 5)) * 0.85];
    const [x, y] = [Math.round(16 + Math.cos(a) * 13 * d), Math.round(13 + Math.sin(a) * 11 * d)];
    r('#d09820', x, y, 2, 3);
    r('#f8d840', x, y, 2, 2);
  }
}

/** Small tree with dark red leaves, in a ring of stones with flowers, 2×2 tiles. */
export function drawRedTree(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  r(C.shadow, 7, 29, 20, 2);
  r('#b89880', 8, 25, 17, 5);
  r('#dcc0a4', 8, 25, 17, 1);
  blooms(r, 10, 22, 13, 3, [C.pink, C.white], 4);
  r(C.trunkDark, 15, 14, 2, 11);
  for (const [x, y, rx, ry] of [[11, 12, 7, 6], [21, 12, 7, 6], [16, 7, 8, 7]]) shrub(r, x, y, rx, ry, ['#502030', '#803040', '#b05058'], x);
}

/** Tree planted not long ago, tied to its cane. */
export function drawSapling(c: Ctx, b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  r(C.shadow, 4, 13, 9, 2);
  r('#d0b078', 10, 1, 1, 13);
  r(C.trunk, 7, 7, 2, 7);
  shrub(r, 7, 4, 4, 4, FRESH, b.x);
}

/** Tomato plants on their canes, behind a pale net stretched over posts, as long as it comes. */
export function drawNetting(c: Ctx, b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  const [W, H] = [b.rows[0].length * 16, b.rows.length * 16];
  r('#8c6c48', 2, 6, W - 4, H - 8);
  for (const foot of [15, H - 4]) {
    r('#6c5038', 3, foot - 1, W - 6, 2);
    for (let x = 6; x < W - 8; x += 9) {
      r('#d8b070', x + 2, foot - 15, 1, 15);
      r(C.leafDark, x, foot - 11, 6, 11);
      r(C.leaf, x, foot - 12, 4, 9);
      r(C.leafLight, x + 1, foot - 12, 2, 2);
      r(C.red, x + 3, foot - 8, 2, 2);
      r(hash(x, foot) > 0.5 ? C.redLight : '#f09038', x, foot - 4, 2, 2);
    }
  }
  r('rgba(232,240,236,.16)', 1, 3, W - 2, H - 5);
  for (let x = 1; x < W; x += 4) r('rgba(248,252,248,.28)', x, 3, 1, H - 5);
  for (let y = 3; y < H - 2; y += 4) r('rgba(248,252,248,.28)', 1, y, W - 2, 1);
  for (let x = 1; x < W; x += Math.floor((W - 4) / 3)) for (const y of [0, H - 12]) {
    r('#90a098', x, y, 2, 11);
    r('#d8e0d8', x, y, 1, 11);
  }
}

/** Rhododendron in bloom against the wall. */
export function drawLilacBush(c: Ctx, b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  const H = b.rows.length * 16;
  shrub(r, 8, H / 2, 7, H / 2 - 2, [C.leafDark, C.leaf, C.leafLight], b.x);
  for (let i = 0; i < 16; i++) {
    const [x, y] = [3 + Math.floor(hash(i, 3) * 9), 5 + Math.floor(hash(i, 8) * (H - 12))];
    r('#9060b0', x, y, 3, 3);
    r('#c898dc', x, y, 2, 2);
  }
}

/** Roses and hydrangeas over a low edging of sticks. */
export function drawRoseBed(c: Ctx, b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  const [W, H] = [b.rows[0].length * 16, b.rows.length * 16];
  r('#6c4830', 1, 3, W - 2, H - 4);
  blooms(r, 2, 1, W - 4, H - 6, [C.pink, C.leaf, '#e0a0a8', C.red], b.x + b.y);
  for (let x = 1; x < W - 1; x += 3) r('#94643c', x, H - 5, 2, 4);
}
