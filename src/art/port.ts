/** The little port: its concrete quay, the slipway down to the water and the boats. */
import type { Building } from '../core/map.ts';

type Ctx = CanvasRenderingContext2D;
type Rect = (color: string, x: number, y: number, w: number, h: number) => void;

const painter = (c: Ctx, ox: number, oy: number): Rect => (color, x, y, w, h) => {
  c.fillStyle = color;
  c.fillRect(ox + x, oy + y, w, h);
};

const QUAY = { light: '#dcd6c8', joint: '#b8b0a0', stain: '#ccc4b4', wall: '#8c8478', wallDark: '#645c58', weed: '#54684c', ring: '#484450' };

/** One tile of quay. `sea`: it drops to the water on its south side. */
export function drawConcrete(c: Ctx, x: number, y: number, ox: number, oy: number, tile: number, sea: boolean) {
  const r = painter(c, ox, oy);
  // Large slabs, 4 by 3 tiles
  if (x % 4 === 0) r(QUAY.joint, 0, 0, 1, tile);
  if (y % 3 === 0) r(QUAY.joint, 0, 0, tile, 1);
  const spot = (x * 7 + y * 13) % 11;
  if (spot < 3) r(QUAY.stain, 3 + spot * 2, 5 + spot, 6, 3);
  if (spot === 5) r(QUAY.joint, 9, 10, 2, 1);
  if (!sea) return;
  r('#f0ecdc', 0, 6, tile, 1);
  r(QUAY.wall, 0, 7, tile, 9);
  r(QUAY.wallDark, 0, 11, tile, 1);
  r(QUAY.wallDark, x % 2 ? 4 : 11, 7, 1, 4);
  r(QUAY.wallDark, x % 2 ? 11 : 4, 12, 1, 4);
  r(QUAY.weed, 0, 14, tile, 2);
  if (spot % 3 === 0) r(QUAY.weed, 5, 12, 4, 2);
  if (x % 5 === 2) {
    // Mooring ring
    r(QUAY.ring, 5, 1, 6, 4);
    r('#787484', 6, 1, 4, 1);
  }
}

/** One tile of slipway, grooved across so that boats and feet do not slip. `depth`: tiles to the water. */
export function drawSlip(c: Ctx, x: number, ox: number, oy: number, tile: number, depth: number) {
  const r = painter(c, ox, oy);
  const wet = depth < 2;
  r(wet ? '#949484' : '#c8c0b0', 0, 0, tile, tile);
  for (let y = 1; y < tile; y += 4) {
    r(wet ? '#78786c' : '#a8a090', 0, y, tile, 1);
    r(wet ? '#a4a494' : '#dcd4c4', 0, y + 1, tile, 1);
  }
  if (wet) for (const i of [1, 8, 12]) r(QUAY.weed, (i + x * 5) % 14, (i * 3) % 13, 3, 2);
}

const LINE = '#283048';
const PAINTS = [
  { hull: '#f4f4ec', shade: '#c4ccd4', band: '#2868b8' },
  { hull: '#3888b8', shade: '#286490', band: '#f4f4ec' },
  { hull: '#d85040', shade: '#a03430', band: '#f4f4ec' },
  { hull: '#48986c', shade: '#30704c', band: '#f8d848' },
];

/** Small fishing boat, three tiles long, bow to the left. */
function hull(r: Rect, x: number, y: number, paint: (typeof PAINTS)[number]) {
  // Far side and inside
  for (const [dy, a, b] of [[0, 8, 40], [1, 4, 42], [2, 2, 43], [3, 1, 43]]) r(LINE, x + a, y + dy, b - a, 1);
  r(paint.hull, x + 6, y + 1, 34, 1);
  r('#885020', x + 7, y + 2, 33, 4);
  r('#b87840', x + 14, y + 2, 4, 4);
  r('#b87840', x + 27, y + 2, 4, 4);
  // Near side
  const rows = [[5, 0, 44], [6, 0, 44], [7, 1, 44], [8, 2, 43], [9, 3, 43], [10, 4, 42], [11, 6, 41], [12, 9, 39]];
  for (const [dy, a, b] of rows) {
    r(LINE, x + a, y + dy, b - a, 1);
    if (dy < 12) r(dy === 7 ? paint.band : dy < 10 ? paint.hull : paint.shade, x + a + 1, y + dy, b - a - 2, 1);
  }
  // Outboard motor
  r('#302c38', x + 41, y - 3, 5, 6);
  r('#686878', x + 42, y - 2, 3, 2);
  r('#302c38', x + 43, y + 3, 2, 8);
}

/** Pulled out of the water, on its wooden props. */
export function drawDinghy(c: Ctx, b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  r('rgba(40,40,72,.28)', 4, 25, 42, 5);
  for (const x of [11, 32]) {
    r('#604028', x, 22, 4, 7);
    r('#886040', x, 22, 2, 6);
  }
  hull(r, 1, 11, PAINTS[b.x % PAINTS.length]);
}

/** At anchor, tied to its buoy. */
export function drawMoored(c: Ctx, b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  hull(r, 2, 9, PAINTS[b.x % PAINTS.length]);
  r('#2c64b0', 6, 22, 38, 2);
  r('#d8f0ff', 4, 21, 9, 1);
  r('#d8f0ff', 20, 23, 18, 1);
  r('#d8ccb0', 2, 15, 1, 8);
  r('#d8ccb0', 3, 23, 2, 1);
  r('#903020', 2, 24, 6, 5);
  r('#f07830', 3, 23, 4, 5);
  r('#f8b070', 3, 24, 2, 2);
  r('#d8f0ff', 1, 29, 8, 1);
}
