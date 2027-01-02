/**
 * The two houses over the east end of the beach, one with a red wooden gable and the other yellow, each behind its
 * garden wall. They really face the beach, to the west, but façades are only seen from the south.
 */
import type { Building } from '../core/map.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  tile: '#d87850', tileLight: '#f09c70', tileDark: '#a85038', tileShade: '#bc6040', line: '#5c3028',
  red: '#a02c30', redLight: '#b84040', redDark: '#741c24',
  stone: '#c8b8a4', stoneLight: '#dccebc', stoneDark: '#b0a08c', seam: '#94846f',
  rough: '#a09888', roughLight: '#bcb4a4', roughDark: '#7c7468', roughSeam: '#5c564c',
  cream: '#f4ecd8', creamDark: '#d4c8ac', yellow: '#f4d08c', yellowLight: '#fce0a4', yellowDark: '#d4a864',
  white: '#f8f6f0', whiteDark: '#ccc8c0', wood: '#a8602c', woodLight: '#cc8440', woodDark: '#5c3420',
  glass: '#506078', glassLight: '#90d0f0', shine: '#e0f8ff', door: '#28242c', doorLight: '#484450',
  leaf: '#4c9c50', leafLight: '#80c464', leafDark: '#2c7040', gold: '#e8b830', goldLight: '#f8dc60', goldDark: '#b08020',
  geranium: '#e03840', pink: '#f088a8', ink: '#34303c', inkLight: '#5c5868', parasol: '#2c6048', parasolLight: '#44806c',
  shadow: 'rgba(40,40,72,.25)',
};

export const brush = (c: Ctx, ox: number, oy: number) => (color: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = color;
  c.fillRect(ox + x, oy + y, w, h);
};
export type Rect = ReturnType<typeof brush>;

/** Always the same scatter for the same spot. */
function chance(x: number, y: number): number {
  let h = Math.imul(x + 311, 374761393) ^ Math.imul(y + 977, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Courses of stone; `course` is the height of each one. */
export function masonry(r: Rect, [seam, ...stones]: string[], x0: number, y0: number, w: number, h: number, course: number, long: number) {
  r(seam, x0, y0, w, h);
  for (let y = 0, row = 0; y < h; y += course, row++)
    for (let x = row % 2 ? -long / 2 : 0; x < w; x += long) {
      const from = Math.max(0, x);
      const wide = Math.min(w, x + long - 1) - from;
      if (wide > 0) r(stones[Math.floor(chance(x0 + x + 9, y0 + y) * stones.length)], x0 + from, y0 + y, wide, Math.min(course - 1, h - y));
    }
}
const ASHLAR = [C.seam, C.stone, C.stoneLight, C.stoneDark, C.stone];
export const RUBBLE = [C.roughSeam, C.rough, C.roughLight, C.roughDark];

type Gable = { mid: number; half: number; top: number; depth: number; slope: number };
/** How far down the roof is in that column, from its ridge. */
const fall = (g: Gable, x: number) => Math.floor(Math.abs(x + 0.5 - g.mid) * g.slope);

/** Two-sided roof with the ridge running away from us, and the front edge as an upside-down V. */
function gableRoof(r: Rect, g: Gable, trim: string, trimDark: string) {
  for (let x = g.mid - g.half; x < g.mid + g.half; x++) {
    const west = x < g.mid;
    const y0 = g.top + fall(g, x);
    r(west ? C.tileLight : C.tile, x, y0, 1, g.depth);
    // Rows of tiles run down from the ridge, so they are seen as slanted lines
    for (let y = 3; y < g.depth; y += 5) {
      r(west ? C.tile : C.tileShade, x, y0 + y, 1, 1);
      if ((Math.abs(x - g.mid) + (y % 2) * 4) % 8 === 0) r(west ? C.tileShade : C.tileDark, x, y0 + y - 2, 1, 3);
    }
    r(C.line, x, y0, 1, 1);
    r(trim, x, y0 + g.depth, 1, 3);
    r(trimDark, x, y0 + g.depth + 3, 1, 1);
  }
  r(C.tileDark, g.mid + 1, g.top, 1, g.depth);
  r(C.tileLight, g.mid - 1, g.top, 2, g.depth);
  for (let y = 2; y < g.depth; y += 5) r(C.tileDark, g.mid - 1, g.top + y, 2, 1);
  for (const x of [g.mid - g.half, g.mid + g.half - 1]) r(C.line, x, g.top + fall(g, x), 1, g.depth + 4);
}

/** Fills the front wall under the roof, from its edge to `bottom`, column by column. */
function front(r: Rect, g: Gable, x0: number, x1: number, bottom: number, color: (y: number) => string) {
  for (let x = x0; x < x1; x++) {
    const from = g.top + g.depth + 4 + fall(g, x);
    for (let y = from; y < bottom; y++) r(color(y), x, y, 1, 1);
    r(C.shadow, x, from, 1, 3);
  }
}

export function pane(r: Rect, frame: string, x: number, y: number, w: number, h: number) {
  r(C.woodDark, x - 1, y - 1, w + 2, h + 2);
  r(frame, x, y, w, h);
  r(C.glass, x + 2, y + 2, w - 4, h - 4);
  r(C.glassLight, x + 2, y + 2, w - 4, h - 6);
  r(C.shine, x + 3, y + 3, 2, h - 8);
  r(frame, x + Math.floor(w / 2) - 1, y + 2, 2, h - 4);
}

export function chimney(r: Rect, x: number, y: number, h: number, color: string, dark: string) {
  r(C.line, x - 1, y - 1, 10, h + 1);
  r(color, x, y, 8, h);
  r(dark, x + 5, y, 3, h);
  r(C.tileDark, x - 1, y, 10, 2);
  r(C.ink, x + 1, y + 3, 6, 2);
}

export function shrub(r: Rect, x: number, y: number, w: number, h: number, [dark, mid, light]: string[]) {
  r(C.shadow, x, y + h - 1, w + 2, 2);
  r(dark, x, y + 3, w, h - 4);
  r(dark, x + 2, y, w - 4, h);
  r(mid, x + 2, y + 2, w - 5, h - 6);
  for (let i = 0; i < (w * h) / 22; i++)
    r(i % 3 ? light : dark, x + 2 + Math.floor(chance(i + 3, x) * (w - 6)), y + 2 + Math.floor(chance(x + 1, i * 5) * (h - 5)), 3, 2);
}
export const GREEN = [C.leafDark, C.leaf, C.leafLight];
const GOLD = [C.goldDark, C.gold, C.goldLight];

/** Garden wall with a coping, and plants hanging over it. */
function gardenWall(r: Rect, x: number, y: number, w: number, h: number, coping: number) {
  masonry(r, RUBBLE, x, y, w, h, 5, 8);
  r(C.white, x, y, w, coping);
  r(C.whiteDark, x, y + coping, w, 1);
  r(C.shadow, x, y + h, w, 2);
}

function steps(r: Rect, x: number, y: number, w: number, h: number) {
  for (let i = 0; i < h; i += 4) {
    r(C.white, x, y + i, w, 2);
    r(C.creamDark, x, y + i + 2, w, 1);
    r(C.rough, x, y + i + 3, w, 1);
  }
}

function chair(r: Rect, x: number, y: number, color: string, light: string) {
  r(C.shadow, x, y + 8, 8, 2);
  r(color, x, y, 7, 5);
  r(light, x + 1, y + 1, 5, 2);
  r(color, x - 1, y + 4, 9, 3);
  r(color, x, y + 7, 1, 2);
  r(color, x + 6, y + 7, 1, 2);
}

/** The one with the red gable. Designed for 9×10 tiles, over grass. */
export function drawRedHouse(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  const g: Gable = { mid: 70, half: 68, top: 6, depth: 48, slope: 0.4 };

  r(C.shadow, 130, 46, 10, 72);
  front(r, g, 10, 130, 92, (y) => (y % 5 === 0 ? C.redDark : y % 5 === 1 ? C.redLight : C.red));
  gableRoof(r, g, C.tileShade, C.line);
  chimney(r, 20, 14, 17, C.cream, C.creamDark);
  r(C.whiteDark, 68, 68, 4, 2); // lamp under the ridge

  // Ground floor of dressed stone, under the overhang of the gable
  masonry(r, ASHLAR, 10, 92, 104, 28, 6, 10);
  r(C.cream, 114, 92, 16, 28);
  r(C.creamDark, 128, 92, 2, 28);
  r(C.redDark, 8, 90, 124, 3);
  r(C.shadow, 10, 93, 120, 3);
  // Window with its blind down, the large one, and the door beside the porch
  r(C.woodDark, 17, 96, 26, 12);
  for (let y = 97; y < 107; y += 2) {
    r(C.woodLight, 18, y, 24, 1);
    r(C.wood, 18, y + 1, 24, 1);
  }
  pane(r, C.wood, 51, 97, 23, 17);
  r(C.white, 55, 100, 4, 9); // curtains
  r(C.white, 66, 100, 4, 9);
  r(C.woodDark, 80, 95, 13, 25);
  r(C.door, 81, 96, 11, 24);
  r(C.doorLight, 83, 98, 3, 8);
  r(C.doorLight, 88, 98, 2, 8);
  r(C.goldLight, 90, 108, 1, 2);
  r(C.ink, 99, 97, 3, 5); // lantern
  r(C.goldLight, 100, 98, 1, 3);
  for (const x of [117, 123]) {
    r(C.woodDark, x, 98, 4, 14);
    r(C.glassLight, x + 1, 99, 2, 12);
  }
  r(C.seam, 10, 119, 120, 1);

  // Terrace: table, chairs and a closed parasol
  r(C.stoneLight, 10, 120, 120, 3);
  r(C.shadow, 10, 120, 120, 1);
  steps(r, 78, 120, 20, 12);
  r(C.ink, 6, 125, 14, 2);
  r(C.inkLight, 6, 124, 14, 1);
  r(C.ink, 7, 127, 1, 6);
  r(C.ink, 18, 127, 1, 6);
  chair(r, 24, 124, C.ink, C.inkLight);
  chair(r, 36, 124, C.ink, C.inkLight);
  chair(r, 48, 124, C.ink, C.inkLight);
  chair(r, 60, 124, C.pink, C.white);
  r(C.whiteDark, 73, 106, 1, 27);
  r(C.parasol, 71, 109, 5, 15);
  r(C.parasolLight, 72, 107, 2, 16);
  chair(r, 104, 124, C.ink, C.inkLight);

  // Garden wall, open where the steps go down
  gardenWall(r, 2, 136, 80, 20, 2);
  gardenWall(r, 104, 136, 38, 20, 3);
  steps(r, 84, 132, 20, 26);
  r(C.white, 82, 130, 3, 28);
  r(C.whiteDark, 84, 130, 1, 28);
  r(C.white, 103, 130, 3, 28);
  r(C.whiteDark, 105, 130, 1, 28);
  for (const [x, long] of [[3, 14], [8, 9], [13, 5], [30, 7], [35, 11], [40, 5]]) {
    r(C.leafDark, x, 135, 5, long);
    r(C.leaf, x, 134, 4, long - 2);
    r(C.leafLight, x + 1, 135, 2, 2);
  }
  r(C.woodDark, 20, 142, 9, 14); // little door in the wall
  r(C.whiteDark, 21, 143, 7, 12);
  for (let x = 22; x < 28; x += 2) r(C.inkLight, x, 144, 1, 11);
  shrub(r, 48, 138, 20, 20, GREEN);
  shrub(r, 64, 131, 18, 26, GOLD);
  shrub(r, 122, 128, 18, 12, GREEN);
}

/** The yellow one. Designed for 8×10 tiles, over grass. */
export function drawYellowHouse(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  const g: Gable = { mid: 63, half: 62, top: 14, depth: 46, slope: 0.32 };

  r(C.shadow, 116, 48, 9, 78);
  front(r, g, 10, 116, 126, () => C.yellow);
  r(C.yellowDark, 113, 86, 3, 40);
  gableRoof(r, g, C.white, C.whiteDark);
  chimney(r, 18, 12, 23, C.stoneDark, C.roughDark);

  // Pair of windows under the ridge
  for (const x of [51, 65]) pane(r, C.white, x, 72, 10, 13);
  r(C.yellowDark, 10, 91, 104, 1);
  r(C.yellowLight, 10, 92, 103, 1);
  // Ground floor: windows full of flowers, on both sides of the door
  for (const x of [17, 85]) {
    pane(r, C.wood, x, 98, 24, 15);
    r(C.woodDark, x - 1, 111, 26, 4);
    r(C.wood, x, 112, 24, 2);
    for (let i = 0; i < 6; i++) {
      r(C.leaf, x + i * 4, 108 + (i % 2), 4, 3);
      r(i % 3 === 1 ? C.goldLight : C.geranium, x + 1 + i * 4, 107 + (i % 2), 2, 2);
    }
  }
  r(C.woodDark, 54, 98, 18, 28);
  r(C.wood, 55, 99, 16, 27);
  r(C.woodLight, 57, 101, 5, 10);
  r(C.woodLight, 64, 101, 5, 10);
  r(C.woodLight, 57, 114, 5, 9);
  r(C.woodLight, 64, 114, 5, 9);
  r(C.goldLight, 68, 112, 1, 2);
  r(C.ink, 46, 100, 4, 6); // lantern
  r(C.goldLight, 47, 102, 2, 3);
  r(C.creamDark, 10, 122, 44, 4);
  r(C.creamDark, 72, 122, 44, 4);
  r(C.shadow, 10, 126, 106, 2);

  // Garden wall, with a thick white coping
  gardenWall(r, 2, 136, 50, 20, 5);
  gardenWall(r, 74, 136, 52, 20, 5);
  steps(r, 54, 126, 18, 32);
  shrub(r, 2, 117, 15, 20, GREEN);
  for (const x of [20, 30, 82, 94, 106]) {
    r(C.leafDark, x, 131, 9, 5);
    r(C.leaf, x + 1, 130, 7, 4);
    r(C.white, x + 2, 130, 2, 2);
    r(C.white, x + 6, 132, 2, 2);
  }
}
