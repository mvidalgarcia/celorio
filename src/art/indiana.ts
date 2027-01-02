/**
 * The house that an emigrant built when he came back from America, white with sky blue arches, cornices and corners and
 * a little tower in the middle; and the restaurant Villamar, behind it.
 */
import type { Building } from '../core/map.ts';
import { hash } from '../core/route.ts';
import { write } from './lettering.ts';

type Ctx = CanvasRenderingContext2D;
type Rect = (color: string, x: number, y: number, w: number, h: number) => void;

const C = {
  white: '#f8f8fc', shade: '#d0d8e8', blue: '#58a8e0', blueLight: '#8cccf4', blueDark: '#3878b0',
  tile: '#d06c48', tileLight: '#ec9068', tileDark: '#a04830', ridge: '#f4b090', line: '#50342c',
  glass: '#4c6484', glassLight: '#a8d0e8', frame: '#f4f4f0', blind: '#e4e4e0', blindDark: '#c0c0bc',
  stone: '#a89c8c', stoneLight: '#c4b8a4', stoneDark: '#7c7064', door: '#6c4430', doorLight: '#94623f', pipe: '#34343c',
  wood: '#7c4830', woodDark: '#542c1c', brick: '#b04c34', brickDark: '#80301f', dark: '#2c2428', curtain: '#e0c898', curtainDark: '#bca06c',
  leaf: '#3c8c44', leafLight: '#68b450', glow: '#f8dc90', shadow: 'rgba(40,40,72,.28)',
};

const painter = (c: Ctx, ox: number, oy: number): Rect => (color, x, y, w, h) => {
  c.fillStyle = color;
  c.fillRect(ox + x, oy + y, w, h);
};

/** Hipped roof `w` wide from `top` to `eaves`, whose ends slope in `hip` pixels. */
export function hipped(r: Rect, x0: number, w: number, top: number, eaves: number, hip: number) {
  const mid = Math.round(top + (eaves - top) * 0.42);
  for (let y = top; y < eaves; y++) {
    const from = Math.round(y < mid ? (hip * (y - top)) / (mid - top) : (hip * (eaves - y)) / (eaves - mid));
    r(C.tileLight, x0, y, from, 1);
    r(y < mid ? C.tileDark : C.tile, x0 + from, y, w - from * 2, 1);
    r(C.tileDark, x0 + w - from, y, from, 1);
    const row = Math.floor(y / 4);
    for (let x = (row % 2) * 3; x < w - 3; x += 6) {
      const near = x >= from && x < w - from;
      if (y % 4 === 0) r(near ? (y < mid ? C.tile : C.tileDark) : x < from ? C.tile : C.line, x0 + x, y, 4, 1);
      else if (near && y > mid && y % 4 === 2) r(hash(x, row) > 0.94 ? '#8c9454' : C.tileLight, x0 + x + 1, y, 2, 1);
    }
    r(C.ridge, x0 + from, y, 2, 1);
    r(C.ridge, x0 + w - from - 2, y, 2, 1);
  }
  r(C.ridge, x0 + hip, mid - 1, w - hip * 2, 2);
  r(C.tileDark, x0 + hip, mid + 1, w - hip * 2, 1);
}

/** Tall window under a blue arch, with its blind a little down. */
function arched(r: Rect, x: number, y: number, w: number, h: number, seed: number) {
  const half = w / 2 + 3;
  for (let dy = 0; dy < 6; dy++) {
    const wide = Math.round(half * Math.sqrt(1 - ((6 - dy - 0.5) / 6.5) ** 2));
    r(dy < 1 ? C.blueLight : C.blue, x + w / 2 - wide, y - 6 + dy, wide * 2, 1);
  }
  r(C.blue, x - 5, y, w + 10, 2);
  r(C.blueDark, x - 5, y + 2, 2, 1);
  r(C.blueDark, x + w + 3, y + 2, 2, 1);
  r(C.blue, x - 3, y, w + 6, h + 1);
  r(C.blueDark, x + w + 2, y + 2, 1, h - 1);
  r(C.frame, x, y - 2, w, h + 2);
  r(C.glass, x + 1, y - 1, w - 2, h);
  r(C.glassLight, x + 1, y - 1, Math.floor(w / 2) - 2, 6);
  r(C.frame, x + w / 2 - 1, y - 1, 2, h);
  const down = 2 + Math.floor(hash(seed, 7) * 7);
  r(C.blind, x + 1, y - 1, w - 2, down);
  for (let k = 1; k < down; k += 2) r(C.blindDark, x + 1, y - 1 + k, w - 2, 1);
  r(C.blueLight, x - 4, y + h + 1, w + 8, 2);
  r(C.blueDark, x - 4, y + h + 3, w + 8, 1);
}

/** Designed for 8×12 tiles. */
export function drawIndiana(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  const [W, H, EAVES, FLOOR, BASE] = [128, 192, 92, 138, 180];
  hipped(r, 0, W, 16, EAVES, 42);
  // Chimneys of stone at both ends of the ridge
  for (const x of [34, 86]) {
    r(C.shadow, x + 8, 34, 4, 18);
    r(C.white, x, 26, 9, 24);
    r(C.shade, x + 6, 26, 3, 24);
    r(C.blue, x - 1, 24, 11, 3);
    r(C.tileDark, x, 21, 9, 3);
  }

  // Front
  r(C.white, 2, EAVES, W - 4, BASE - EAVES);
  r(C.shade, W - 5, EAVES, 3, BASE - EAVES);
  r(C.blue, 0, EAVES - 2, W, 5);
  r(C.blueLight, 0, EAVES - 2, W, 1);
  r(C.blueDark, 0, EAVES + 2, W, 1);
  r(C.shadow, 2, EAVES + 3, W - 4, 2);
  for (let x = 8; x < W - 8; x += 9) r(C.blue, x, EAVES + 3, 3, 3); // dentils
  r(C.blue, 2, FLOOR, W - 4, 3);
  r(C.blueLight, 2, FLOOR, W - 4, 1);
  r(C.blue, 2, FLOOR + 5, W - 4, 1);
  for (let y = EAVES + 6, i = 0; y < BASE - 2; y += 6, i++) {
    if (y > FLOOR - 4 && y < FLOOR + 6) continue;
    const long = i % 2 ? 9 : 6;
    for (const x of [2, W - 2 - long]) {
      r(C.blue, x, y, long, 5);
      r(C.blueLight, x, y, long, 1);
    }
  }
  for (const [i, x] of [20, 94].entries()) {
    arched(r, x, EAVES + 15, 14, 22, i);
    arched(r, x, FLOOR + 16, 14, 18, i + 2);
  }
  // Basement of stone, with its little gratings
  r(C.stoneDark, 2, BASE, W - 4, H - BASE);
  for (let y = BASE + 1, row = 0; y < H - 1; y += 4, row++)
    for (let x = 2 + (row % 2) * 5; x < W - 4; x += 10) r(hash(x, row) > 0.5 ? C.stone : C.stoneLight, x, y, Math.min(9, W - 2 - x), 3);
  for (const x of [22, 96]) {
    r(C.dark, x, BASE + 3, 10, 5);
    for (let k = 2; k < 10; k += 3) r(C.stone, x + k, BASE + 3, 1, 5);
  }

  // The tower, a bit forward: it rises over the eaves with its own roof
  const [x0, w, top] = [45, 38, 50];
  r(C.shadow, x0 + w, top + 8, 5, BASE - top - 8);
  r(C.white, x0, top, w, BASE - top);
  r(C.shade, x0 + w - 2, top, 2, BASE - top);
  for (const x of [x0, x0 + w - 4]) {
    r(C.blue, x, top, 4, BASE - top);
    r(C.blueLight, x, top, 1, BASE - top);
  }
  for (const y of [EAVES - 2, FLOOR]) {
    r(C.blue, x0 - 1, y, w + 2, 4);
    r(C.blueLight, x0 - 1, y, w + 2, 1);
  }
  for (let y = 0; y < 20; y++) {
    const half = Math.round(3 + (y * 20) / 20);
    r(C.tileLight, x0 + w / 2 - half, top - 18 + y, half, 1);
    r(C.tile, x0 + w / 2, top - 18 + y, half, 1);
    if (y % 4 === 3) r(C.tileDark, x0 + w / 2 - half, top - 18 + y, half * 2, 1);
  }
  r(C.ridge, x0 + w / 2 - 1, top - 19, 2, 20);
  r(C.line, x0 + w / 2 - 1, top - 27, 1, 8);
  r(C.glow, x0 + w / 2 - 2, top - 25, 3, 2);
  r(C.blue, x0 - 4, top + 2, w + 8, 4);
  r(C.blueLight, x0 - 4, top + 2, w + 8, 1);
  r(C.shadow, x0, top + 6, w, 2);
  // Three narrow panes on top
  for (let i = 0; i < 3; i++) {
    const x = x0 + 7 + i * 9;
    r(C.blue, x - 1, top + 10, 8, 20);
    r(C.frame, x, top + 11, 6, 18);
    r(C.glass, x + 1, top + 12, 4, 16);
    r(C.glassLight, x + 1, top + 12, 2, 6);
    r(C.frame, x + 1, top + 20, 4, 1);
  }
  // Glazed balcony
  r(C.blue, x0 + 5, EAVES + 6, w - 10, 34);
  for (let i = 0; i < 4; i++) {
    const x = x0 + 7 + i * 6;
    r(C.frame, x, EAVES + 8, 6, 30);
    r(C.glass, x + 1, EAVES + 9, 4, 22);
    r(C.glassLight, x + 1, EAVES + 9, 2, 8);
    r(C.frame, x, EAVES + 20, 6, 1);
  }
  r(C.white, x0 - 3, EAVES + 32, w + 6, 2);
  for (let x = x0 - 2; x < x0 + w + 2; x += 3) r(C.blueDark, x, EAVES + 34, 1, 9);
  r(C.blueDark, x0 - 3, EAVES + 33, w + 6, 1);
  r(C.blueLight, x0 - 4, EAVES + 43, w + 8, 2);
  r(C.shadow, x0 - 2, FLOOR + 3, w + 4, 3);
  // Door with its fanlight, at the top of the steps
  r(C.blue, x0 + 7, FLOOR + 8, 24, BASE - FLOOR - 4);
  r(C.blueLight, x0 + 7, FLOOR + 8, 24, 1);
  r(C.frame, x0 + 10, FLOOR + 11, 18, 7);
  r(C.glassLight, x0 + 11, FLOOR + 12, 7, 5);
  r(C.glass, x0 + 20, FLOOR + 12, 7, 5);
  r(C.door, x0 + 10, FLOOR + 19, 18, BASE - FLOOR - 15);
  for (const x of [x0 + 12, x0 + 20]) {
    r(C.doorLight, x, FLOOR + 21, 6, 8);
    r(C.doorLight, x, FLOOR + 31, 6, 8);
  }
  r(C.line, x0 + 19, FLOOR + 19, 1, BASE - FLOOR - 15);
  r(C.glow, x0 + 17, FLOOR + 30, 1, 2);
  for (let i = 0; i < 3; i++) {
    const wide = 24 + i * 6;
    r('#dcd4c8', x0 + w / 2 - wide / 2, BASE + i * 4, wide, 3);
    r(C.stoneDark, x0 + w / 2 - wide / 2, BASE + i * 4 + 3, wide, 1);
  }
  // Pipes of the gutter, and hydrangeas at the foot
  for (const x of [42, 85]) r(C.pipe, x, EAVES + 3, 1, BASE - EAVES);
  for (const x of [6, 14, 34, 86, 108, 116]) {
    r(C.leaf, x, H - 8, 9, 7);
    r(C.leafLight, x + 1, H - 8, 4, 2);
    r('#88a0e8', x + 2, H - 7, 3, 3);
    r('#c0a0e8', x + 6, H - 5, 2, 2);
  }
}

/** Designed for 11×10 tiles. */
export function drawVillamar(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  const [W, H, EAVES, PORCH] = [176, 160, 74, 112];
  // Plain roof of two slopes
  for (let y = 6; y < EAVES; y++) {
    const near = y > 34;
    r(near ? C.tile : C.tileDark, 0, y, W, 1);
    const row = Math.floor(y / 4);
    for (let x = (row % 2) * 3; x < W; x += 6) {
      if (y % 4 === 0) r(near ? C.tileDark : C.tile, x, y, 4, 1);
      else if (near && y % 4 === 2) r(hash(x, row + 50) > 0.95 ? '#8c9454' : C.tileLight, x + 1, y, 2, 1);
    }
  }
  r(C.ridge, 0, 33, W, 2);
  r(C.tileDark, 0, 35, W, 1);
  for (const x of [22, 138]) {
    r(C.shadow, x + 9, 26, 4, 16);
    r(C.brick, x, 14, 10, 26);
    r(C.brickDark, x + 7, 14, 3, 26);
    for (let y = 18; y < 40; y += 4) r(C.brickDark, x, y, 10, 1);
    r(C.brickDark, x - 1, 12, 12, 3);
    r(C.tileLight, x + 2, 8, 6, 4);
  }
  r(C.frame, 78, 46, 16, 14);
  r(C.glass, 80, 48, 12, 10);
  r(C.glassLight, 80, 48, 6, 4);
  // Upstairs
  r(C.wood, 0, EAVES, W, 3);
  r(C.white, 2, EAVES + 3, W - 4, H - EAVES - 3);
  r(C.shade, W - 4, EAVES + 3, 2, H - EAVES - 3);
  r(C.shadow, 2, EAVES + 3, W - 4, 3);
  for (const [x, w] of [[12, 20], [44, 32]]) {
    r(C.woodDark, x, EAVES + 10, w, 20);
    r(C.wood, x + 1, EAVES + 11, w - 2, 18);
    for (let k = 3; k < w - 6; k += 9) {
      r(C.glass, x + k, EAVES + 13, 7, 14);
      r(C.glassLight, x + k, EAVES + 13, 3, 5);
    }
    r(C.wood, x - 2, EAVES + 30, w + 4, 2);
  }
  write(r, 'VILLAMAR', C.blueDark, 102, EAVES + 15);
  for (let k = 0; k < 42; k++) r(C.blue, 102 + k, EAVES + 25 + (Math.floor(k / 3) % 2), 1, 1); // a wave under the name
  // Porch with its own little roof
  for (let y = 0; y < 14; y++) {
    r(y % 4 === 3 ? C.tileDark : C.tile, 36 - Math.floor(y / 3), PORCH + y, W - 36 + Math.floor(y / 3), 1);
    if (y % 4 === 1) for (let x = 36; x < W - 2; x += 6) r(C.tileLight, x, PORCH + y, 3, 1);
  }
  r(C.wood, 32, PORCH + 14, W - 32, 3);
  r(C.dark, 38, PORCH + 17, W - 40, H - PORCH - 17);
  // Inside, the lights and the bar
  for (let x = 48; x < W - 10; x += 22) {
    r(C.glow, x, PORCH + 21, 4, 3);
    r('rgba(248,220,144,.25)', x - 3, PORCH + 19, 10, 9);
  }
  r(C.wood, 108, PORCH + 34, 54, 12);
  r(C.doorLight, 108, PORCH + 34, 54, 2);
  for (const [x, color] of [[114, '#68b450'], [120, '#68b450'], [128, '#e0c060'], [140, '#d05040'], [150, '#68b450']] as const) r(color, x, PORCH + 29, 2, 5);
  // Way in, on the tile of the door
  r(C.woodDark, 78, PORCH + 19, 20, H - PORCH - 19);
  r(C.glass, 80, PORCH + 21, 16, H - PORCH - 23);
  r(C.glow, 81, PORCH + 22, 6, 20);
  r(C.wood, 87, PORCH + 21, 2, H - PORCH - 21);
  for (const x of [34, 68, 102, W - 8]) {
    r(C.woodDark, x, PORCH + 17, 5, H - PORCH - 17);
    r(C.wood, x, PORCH + 17, 3, H - PORCH - 17);
  }
  for (const x of [40, 62, 107]) {
    r(C.curtain, x, PORCH + 17, 6, 26);
    r(C.curtainDark, x + 4, PORCH + 17, 2, 26);
    r(C.curtainDark, x, PORCH + 31, 6, 2);
  }
  // At the side, a window, and stone along the foot
  r(C.woodDark, 9, PORCH + 12, 18, 18);
  r(C.glass, 11, PORCH + 14, 14, 14);
  r(C.glassLight, 11, PORCH + 14, 6, 6);
  r(C.wood, 17, PORCH + 14, 2, 14);
  r(C.stoneDark, 2, H - 8, 32, 8);
  for (let x = 3; x < 32; x += 8) {
    r(C.stoneLight, x, H - 7, 6, 3);
    r(C.stone, x + (x % 3), H - 3, 6, 2);
  }
  for (const x of [44, 164]) {
    r(C.brick, x, H - 8, 8, 7);
    r(C.leaf, x - 1, H - 16, 10, 9);
    r(C.leafLight, x + 1, H - 15, 4, 3);
  }
}
