/** Chiki Bar: an old white house with a wooden gallery, and its terrace with awnings behind a low wall. */
import type { Building } from '../core/map.ts';
import { write } from './lettering.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  tile: '#c46840', tileLight: '#e09068', tileDark: '#944828', line: '#4c2c20',
  wall: '#f8f6f0', wallShade: '#d4d0cc', recess: '#dcc4b0', recessDark: '#b89c88',
  wood: '#5c3424', woodLight: '#885038', woodDark: '#381c14', glass: '#384454', glassLight: '#8ca8bc',
  stone: '#b0a088', stoneLight: '#ccbea4', stoneDark: '#8c7c68', seam: '#6c6050',
  ink: '#28242c', steel: '#b0b4bc', steelDark: '#686c78', paper: '#e8ecf0', paperBlue: '#78b4d0',
  pot: '#c05830', geranium: '#e03840', leaf: '#4c9848', leafDark: '#2c6c38', leafLight: '#84c45c',
  canvas: '#b4b4a4', canvasLight: '#ccccbc', canvasDark: '#8c8c80', rail: '#7c8488', shadow: 'rgba(40,40,72,.25)',
};

const brush = (c: Ctx, ox: number, oy: number) => (color: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = color;
  c.fillRect(ox + x, oy + y, w, h);
};
type Rect = ReturnType<typeof brush>;

/** Always the same scatter for the same spot. */
const chance = (x: number, y: number) => ((x * 73 + y * 151 + x * y * 7) % 101) / 101;

function masonry(r: Rect, x0: number, y0: number, w: number, h: number) {
  r(C.seam, x0, y0, w, h);
  for (let y = 0, row = 0; y < h; y += 5, row++)
    for (let x = row % 2 ? -4 : 0; x < w; x += 8) {
      const from = Math.max(0, x);
      const wide = Math.min(w, x + 7) - from;
      if (wide > 0) r([C.stone, C.stoneLight, C.stoneDark][Math.floor(chance(x0 + x + 9, y0 + y) * 3)], x0 + from, y0 + y, wide, Math.min(4, h - y));
    }
}

/** Tiled roof that widens towards the eaves by `slope` pixels on each side. */
function roof(r: Rect, x0: number, y0: number, w: number, h: number, slope: number) {
  for (let y = 0; y < h; y++) {
    const out = Math.round((slope * (y + 1)) / h);
    const [from, wide] = [x0 - out, w + out * 2];
    r(y < h / 3 ? C.tileLight : C.tile, from, y0 + y, wide, 1);
    for (let x = from + ((x0 + 400 - from) % 5); x < from + wide; x += 5) r(y < h / 3 ? C.tile : C.tileDark, x, y0 + y, 1, 1);
    r(C.line, from, y0 + y, 1, 1);
    r(C.line, from + wide - 1, y0 + y, 1, 1);
  }
  r(C.line, x0, y0 - 1, w, 1);
  const [from, wide] = [x0 - slope, w + slope * 2];
  for (let x = from; x < from + wide; x += 5) r(C.tileLight, x + 1, y0 + h - 2, 3, 2);
  r(C.wood, from + 2, y0 + h, wide - 4, 3);
  r(C.woodDark, from + 2, y0 + h + 2, wide - 4, 1);
}

function casement(r: Rect, x: number, y: number, w: number, h: number) {
  r(C.woodDark, x, y, w, h);
  r(C.woodLight, x + 1, y + 1, w - 2, h - 2);
  const pane = Math.floor((w - 5) / 2);
  for (const px of [x + 2, x + w - 2 - pane]) {
    r(C.glass, px, y + 2, pane, h - 4);
    r(C.glassLight, px, y + 2, Math.max(1, pane - 2), 3);
    r(C.woodLight, px, y + Math.floor(h / 2), pane, 1);
  }
}

/** The house, with its top-left corner at (ox, oy). Designed for 11×8 tiles, over grass. */
export function drawChiki(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);

  // Lower wings, on both sides of the tall middle part
  r(C.steel, 158, 24, 5, 14); // flue of the kitchen
  r(C.steelDark, 161, 24, 2, 14);
  r(C.steelDark, 155, 22, 11, 3);
  roof(r, 16, 36, 40, 12, 8);
  roof(r, 120, 36, 40, 12, 8);
  r(C.wall, 12, 51, 152, 24);
  r(C.shadow, 12, 51, 152, 2);
  r(C.wallShade, 160, 51, 4, 24);
  casement(r, 24, 55, 17, 16);
  casement(r, 135, 55, 17, 16);
  r(C.steelDark, 156, 62, 1, 9); // satellite dish
  r(C.wall, 153, 58, 8, 7);
  r(C.steel, 155, 60, 5, 4);

  // Top floor under its own roof
  r(C.steelDark, 88, 0, 1, 7);
  r(C.steelDark, 85, 2, 8, 1);
  roof(r, 58, 7, 60, 13, 14);
  r(C.wood, 50, 23, 76, 26);
  r(C.wall, 53, 23, 70, 24);
  r(C.shadow, 53, 23, 70, 3);
  casement(r, 58, 28, 14, 14);
  casement(r, 104, 28, 14, 14);
  r(C.woodDark, 80, 26, 16, 21);
  casement(r, 81, 26, 14, 13);
  for (let x = 80; x < 96; x += 3) r(C.woodLight, x, 40, 1, 7);
  r(C.wood, 79, 39, 18, 1);
  r(C.wood, 48, 47, 80, 3);

  // Open gallery, with flower pots along the edge
  r(C.recess, 51, 50, 74, 25);
  r(C.recessDark, 51, 50, 74, 4);
  for (const x of [57, 80, 103]) casement(r, x, 56, 16, 17);
  for (const x of [50, 76, 98, 123]) {
    r(C.wood, x, 50, 3, 24);
    r(C.woodDark, x + 2, 50, 1, 24);
  }
  for (const x of [56, 68, 83, 92, 104, 115]) {
    r(C.leaf, x, 67, 5, 3);
    r(C.geranium, x + 1, 66, 2, 2);
    r(C.pot, x + 1, 70, 3, 4);
  }

  // Ground floor, under a strip of tiles
  r(C.wall, 4, 82, 168, 44);
  r(C.wallShade, 168, 82, 4, 44);
  roof(r, 6, 74, 164, 6, 4);
  r(C.shadow, 4, 83, 168, 2);
  masonry(r, 4, 110, 168, 16);
  const big: Rect = (color, x, y, w, h) => r(color, x * 2, y * 2, w * 2, h * 2);
  write(big, 'CHIKI', C.ink, 16, 43);
  write(big, 'BAR', C.ink, 55, 43);
  for (const [x, w] of [[14, 38], [112, 42]]) {
    r(C.woodDark, x, 101, w, 14);
    for (let i = 2; i < w - 4; i += 9) {
      r(C.glass, x + i, 103, 7, 10);
      r(C.glassLight, x + i, 103, 4, 3);
      r(C.woodLight, x + i, 108, 7, 1);
    }
    r(C.woodLight, x - 1, 115, w + 2, 1);
  }
  // Notice board
  r(C.woodDark, 57, 101, 17, 14);
  r(C.glass, 58, 102, 15, 12);
  for (const [x, y, color] of [[59, 103, C.paperBlue], [64, 103, C.paper], [68, 103, C.paper], [60, 109, C.paper], [66, 109, C.paperBlue]] as const) r(color, x, y, 4, 4);
  // Door, and the lantern over it
  r(C.woodDark, 79, 98, 18, 28);
  r(C.ink, 81, 100, 14, 26);
  r(C.wood, 81, 100, 4, 26);
  r(C.stoneLight, 78, 124, 20, 2);
  r(C.ink, 86, 86, 5, 8);
  r(C.leafLight, 87, 88, 3, 4);
  r(C.ink, 87, 85, 3, 1);
  // Barrel used as a table
  r(C.shadow, 99, 124, 13, 3);
  r(C.wood, 100, 110, 10, 16);
  r(C.woodLight, 102, 110, 3, 16);
  for (const y of [112, 117, 122]) r(C.steelDark, 100, y, 10, 1);
  r(C.woodDark, 100, 109, 10, 2);
  r(C.shadow, 4, 126, 168, 2);
}

/** Canvas awning on posts, 4×3 tiles. */
export function drawAwning(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  r(C.shadow, 3, 34, 58, 13);
  for (const x of [3, 59]) {
    r(C.steelDark, x, 30, 2, 17);
    r(C.steel, x, 30, 1, 17);
  }
  // A table with its chairs, in the shade
  r(C.steelDark, 22, 38, 3, 8);
  r(C.steelDark, 39, 38, 3, 8);
  r(C.canvasLight, 26, 37, 12, 3);
  r(C.steelDark, 31, 40, 2, 6);
  r(C.canvasLight, 1, 2, 62, 12);
  r(C.canvas, 1, 14, 62, 15);
  for (const x of [16, 32, 48]) r(C.canvasDark, x, 3, 1, 26);
  r(C.wall, 1, 13, 62, 1);
  r(C.canvasDark, 1, 28, 62, 1);
  for (let x = 1; x < 63; x++) {
    const drop = 6 + Math.round(Math.abs(Math.sin((x * Math.PI) / 8)) * 2);
    r(C.canvasLight, x, 29, 1, drop);
    r(C.canvasDark, x, 28 + drop, 1, 1);
  }
}

/** Low wall with a railing full of ivy and a planter, 6×2 tiles. The pillar and the iron gate go on its inner end. */
function drawWall(c: Ctx, ox: number, oy: number, mirrored: boolean) {
  const plain = brush(c, ox, oy);
  const r: Rect = (color, x, y, w, h) => plain(color, mirrored ? 96 - x - w : x, y, w, h);
  r(C.leafDark, 0, 6, 76, 14);
  for (let y = 6; y < 20; y += 2)
    for (let x = 0; x < 76; x += 2) {
      const n = chance(x + 3, y + 11);
      if (n < 0.55) r(n < 0.2 ? C.leafLight : C.leaf, x, y, 2, 2);
    }
  for (const x of [0, 36, 73]) r(C.rail, x, 3, 3, 18);
  r(C.rail, 0, 4, 76, 2);
  for (const from of [3, 39])
    for (let i = 0; i < 34; i++) r(C.rail, from + i, from === 3 ? 18 - Math.floor(i / 3) : 7 + Math.floor(i / 3), 1, 2);
  r(C.wall, 0, 20, 76, 3);
  masonry(r, 0, 23, 76, 9);
  // Planter
  r(C.pot, 18, 17, 34, 5);
  r(C.tileDark, 18, 21, 34, 1);
  for (let x = 18; x < 52; x += 3) {
    r(C.leafLight, x, 13 + (x % 2), 2, 5);
    r(C.leaf, x + 2, 14, 1, 4);
  }
  r(C.geranium, 24, 12, 3, 2);
  r(C.geranium, 42, 13, 3, 2);
  // Pillar and gate, open
  r(C.wall, 76, 1, 14, 31);
  r(C.wallShade, 87, 1, 3, 31);
  r(C.stoneLight, 75, 0, 16, 3);
  for (const x of [91, 93, 95]) r(C.ink, x, 4, 1, 27);
  r(C.ink, 90, 6, 6, 1);
  r(C.ink, 90, 28, 6, 1);
}
export const drawWestWall = (c: Ctx, _b: Building, ox: number, oy: number) => drawWall(c, ox, oy, false);
export const drawEastWall = (c: Ctx, _b: Building, ox: number, oy: number) => drawWall(c, ox, oy, true);
