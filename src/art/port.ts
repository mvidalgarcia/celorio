/** The little port: its concrete quay, the slipway, the house of the sailing club and the boats on their trailers. */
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
  // Low blocks along the western stretch, a yellow line further in, and the railing by the pier with its stairs
  if (x < 110) for (const i of [0, 8]) {
    r('#b0a898', i, 3, 7, 4);
    r('#d8d2c4', i, 3, 7, 2);
  }
  else r('#e0b030', 0, 5, tile, 1);
  if (x >= 128 && x < 134) {
    r('#a8b0b8', 0, -5, tile, 1);
    r('#a8b0b8', 0, -1, tile, 1);
    r('#788088', 3, -6, 2, 12);
  }
  if (x === 134) for (let i = 0; i < 4; i++) {
    r('#c8c0b0', i * 4, 7 + i * 2, 4, 9 - i * 2);
    r('#f0ecdc', i * 4, 7 + i * 2, 4, 1);
  }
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

type Look = { hull: string; shade: string; band: string; tarp?: string; fold?: string; rib?: boolean };
/** The boats on the quay, by their column: what lay there in September 2023. */
const LOOKS: Record<number, Look> = {
  101: { hull: '#e8e8e4', shade: '#b8bcc0', band: '#e8e8e4', tarp: '#2870c0', fold: '#185090' },
  119: { hull: '#f4f4ec', shade: '#c4ccd4', band: '#f4f4ec', tarp: '#a8acb4', fold: '#848890' },
  123: { hull: '#f4f4ec', shade: '#c4ccd4', band: '#2868b8' },
  126: { hull: '#f4f4ec', shade: '#c4ccd4', band: '#e07030' },
  130: { hull: '#f4f4ec', shade: '#c4ccd4', band: '#f4f4ec', tarp: '#dcdcd8', fold: '#b4b4b4' },
  136: { hull: '#484c58', shade: '#30343c', band: '#686c78', rib: true },
};

/** Boat on its road trailer, bow to the left. */
export function drawDinghy(c: Ctx, b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  const look = LOOKS[b.x] ?? LOOKS[123];
  r('rgba(40,40,72,.28)', 4, 27, 42, 4);
  // Trailer: drawbar, frame and wheel
  r('#787c84', 0, 24, 12, 2);
  r('#787c84', 8, 22, 34, 2);
  r('#282830', 27, 23, 9, 8);
  r(look.rib ? '#c83030' : '#a8acb4', 30, 25, 3, 4);
  for (const [dy, a, w] of [[10, 5, 40], [11, 3, 42], [12, 3, 42], [13, 2, 44], [14, 2, 44], [15, 3, 43], [16, 4, 42], [17, 5, 41], [18, 7, 39], [19, 9, 36], [20, 12, 32]]) {
    r(LINE, a, dy, w, 1);
    r(dy === 13 ? look.band : dy < 16 ? look.hull : look.shade, a + 1, dy, w - 2, 1);
  }
  if (look.tarp) {
    for (const [dy, a, w] of [[4, 18, 20], [5, 14, 27], [6, 10, 33], [7, 7, 38], [8, 5, 40], [9, 4, 42], [10, 4, 42], [11, 4, 42]]) r(look.tarp, a, dy, w, 1);
    for (const x of [15, 26, 37]) r(look.fold!, x, 7, 2, 6);
  } else {
    r(LINE, 7, 9, 36, 1);
    if (look.rib) {
      r('#202028', 4, 15, 42, 1);
      r('#e8e8e4', 19, 3, 9, 7);
      r('#808890', 20, 4, 6, 3);
      r('#c8ccd0', 34, 2, 2, 8);
    } else {
      r('#e8e4d8', 16, 5, 14, 5);
      r('#486078', 18, 6, 10, 3);
    }
    r('#302c38', 43, 7, 4, 9);
  }
}

/** White house of the sailing club, 5×4 tiles: green plinth, yellow band, a terrace on its roof and a cabin like a ship's bridge. */
export function drawHarbourHouse(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  const white = '#f4f4ec', grey = '#c8c8c0', green = '#1c6058', dark = '#12443e', yellow = '#e8b830';
  r('rgba(40,40,72,.25)', 4, 62, 80, 5);
  // Terrace
  r('#a8a49c', 0, 16, 80, 20);
  r('#beb9b0', 2, 18, 76, 16);
  // Cabin
  r(LINE, 19, 1, 34, 29);
  r(white, 20, 2, 32, 10);
  r(green, 20, 12, 32, 17);
  r(yellow, 20, 12, 32, 2);
  r('#486078', 31, 4, 9, 6);
  r(grey, 20, 10, 32, 1);
  // Mast beside it
  r(white, 12, 1, 2, 27);
  r(white, 9, 5, 8, 1);
  // Chimney
  r(LINE, 63, 5, 11, 24);
  r(white, 64, 9, 9, 19);
  r(grey, 66, 6, 5, 3);
  r('#383030', 66, 18, 5, 6);
  // Railing
  r(white, 0, 26, 80, 1);
  r(white, 0, 31, 80, 1);
  for (let x = 0; x < 80; x += 9) r(white, x, 26, 2, 10);
  r(white, 78, 26, 2, 10);
  // Ledge and front
  r(white, 0, 35, 80, 4);
  r(grey, 0, 38, 80, 1);
  r(white, 2, 39, 76, 13);
  r(yellow, 2, 51, 76, 2);
  r(green, 2, 53, 76, 11);
  r(dark, 2, 62, 76, 2);
  for (const x of [5, 35]) for (let y = 43; y < 50; y += 2) r('#98988c', x, y, 8, 1);
  r('#2858a8', 16, 40, 16, 9);
  for (const y of [42, 44, 46]) r(white, 18, y, y === 44 ? 10 : 12, 1);
  for (const x of [45, 68]) {
    r(LINE, x, 42, 8, 22);
    r('#a8acb0', x + 1, 43, 6, 20);
    r('#585c64', x + 5, 53, 1, 2);
  }
  // Pennant of the club
  for (let i = 0; i < 5; i++) r('#208048', 56 + i * 2, 41 + i / 2, 2, 6 - i);
  r(yellow, 57, 43, 2, 2);
}

/** Galvanised scaffold against the cliff, 3×2 tiles, where small craft are stored. */
export function drawBoatRack(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  for (const y of [5, 15, 25]) {
    r('#d0d6dc', 0, y, 48, 1);
    r('#788088', 0, y + 1, 48, 1);
  }
  for (const x of [0, 15, 31, 46]) r('#909aa4', x, 2, 2, 30);
}

/** Blue metal stands by the cliff. */
export function drawBlueRack(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  r('#2858a8', 2, 4, 28, 2);
  r('#2858a8', 2, 9, 28, 2);
  for (const x of [3, 11, 19, 27]) r('#1c3c78', x, 2, 2, 13);
}

/** The blue davit at the end of the pier, with its white jib, 2×3 tiles. */
export function drawDavit(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  r('rgba(40,40,72,.28)', 20, 44, 12, 4);
  r('#183c80', 18, 41, 11, 5);
  r('#2458b0', 21, 8, 5, 34);
  r('#5888d8', 21, 8, 2, 34);
  r(LINE, 1, 1, 30, 9);
  r('#e8e8e4', 2, 2, 28, 6);
  r('#2458b0', 6, 5, 16, 1);
  r('#484450', 5, 9, 1, 11);
  r('#484450', 3, 20, 4, 2);
}

export function drawBollard(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  r('rgba(40,40,72,.28)', 5, 12, 9, 3);
  r(LINE, 4, 4, 8, 10);
  r('#f4f4ec', 5, 7, 6, 6);
  r('#f4f4ec', 4, 4, 8, 3);
  r('#b8bcc0', 9, 7, 2, 6);
}

/** Yellow buoy in the harbour. */
export function drawBuoy(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  r('#2c64b0', 3, 11, 11, 2);
  r('#d8f0ff', 1, 13, 7, 1);
  r('#a87c20', 5, 5, 6, 7);
  r('#f0c828', 5, 5, 4, 6);
  r('#f8e888', 6, 6, 2, 2);
}
