/** What stands beside the streets: wooden poles with their cables, rubbish containers, litter bins, stop signs and seats. */
import type { Building } from '../core/map.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  wood: '#846850', woodLight: '#a88c70', woodDark: '#5c4434', cap: '#c4ccd0', china: '#e8ece8', chinaDark: '#98a4a4', cable: '#34343c',
  green: '#3c7c4c', greenLight: '#58a064', greenDark: '#28583a', rim: '#1f4430', yellow: '#e0b428', yellowDark: '#b08818', wheel: '#282830',
  steel: '#a4acb4', steelDark: '#70787f', red: '#d02c2c', redDark: '#9c2020', white: '#f8f8f4',
  plank: '#a86c3c', plankDark: '#744824', iron: '#34343c', shadow: 'rgba(40,40,72,.25)', weed: '#58a848',
};

const brush = (c: Ctx, ox: number, oy: number) => (color: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = color;
  c.fillRect(ox + x, oy + y, w, h);
};

/** Pixels of a pole; `foot` is the middle of its base, and `cable` how far below its top the cables hang from. */
export const POLE = { width: 18, height: 84, foot: 9, cable: 7 };

export function drawPoleBase(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  r(C.shadow, 8, 12, 9, 2);
  for (const x of [4, 11]) r(C.weed, x, 10, 1, 4);
}

export function drawPole(c: Ctx) {
  const r = brush(c, 0, 0);
  r(C.woodDark, 7, 1, 5, 82);
  r(C.wood, 7, 1, 4, 82);
  r(C.woodLight, 7, 1, 1, 82);
  for (let y = 14; y < 80; y += 11) r(C.woodDark, 9, y, 1, 5);
  r(C.cap, 7, 0, 5, 1);
  // Arm with its insulators
  r(C.woodDark, 1, 9, 16, 3);
  r(C.wood, 1, 9, 16, 1);
  for (const x of [1, 14]) {
    r(C.china, x, 5, 3, 4);
    r(C.chinaDark, x + 2, 5, 1, 4);
  }
  // Box, and the tube of the cable that goes down
  r(C.steelDark, 11, 24, 5, 8);
  r(C.steel, 11, 24, 4, 7);
  r(C.iron, 11, 32, 1, 38);
}

/** Two containers with their lids, the ordinary one and the one for packaging. 2×1 tiles. */
export function drawBins(c: Ctx, b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  // The pair of the teardrop is green and grey
  const second = b.kind === 'greybins' ? (['#b4b0a4', '#d4d0c4', '#84806f'] as const) : ([C.yellow, '#f4d058', C.yellowDark] as const);
  for (const [x, body, light, dark] of [[1, C.green, C.greenLight, C.greenDark], [17, ...second]] as const) {
    r(C.shadow, x + 2, 13, 13, 2);
    r(C.rim, x, 0, 14, 5);
    r(light, x + 1, 0, 12, 1);
    r(body, x + 1, 1, 12, 3);
    r(dark, x, 5, 14, 9);
    r(body, x + 1, 5, 11, 8);
    r(light, x + 1, 5, 1, 7);
    for (const u of [4, 7, 10]) r(dark, x + u, 6, 1, 6);
    r(C.white, x + 5, 8, 3, 2);
    for (const u of [1, 11]) r(C.wheel, x + u, 13, 2, 2);
  }
}

/** Litter bin hanging from its post. */
export function drawLitter(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  r(C.shadow, 6, 13, 8, 2);
  r(C.iron, 4, 1, 2, 13);
  r(C.iron, 6, 2, 7, 9);
  r(C.greenDark, 6, 3, 7, 8);
  r(C.green, 7, 3, 5, 7);
  r(C.greenLight, 7, 3, 1, 7);
  r(C.iron, 7, 4, 5, 1);
}

/** Seat of wooden planks on iron legs, 2 tiles long. */
export function drawSeat(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  r(C.shadow, 4, 13, 27, 2);
  for (const x of [5, 25]) r(C.iron, x, 2, 2, 12);
  for (const y of [1, 4, 8, 10]) {
    r(C.plank, 2, y, 28, 2);
    r(C.plankDark, 2, y + 1, 28, 1);
  }
}

/** Pixels of the stop sign; `foot` is the middle of its base. */
export const STOP = { width: 16, height: 42, foot: 8 };

export function drawStopBase(c: Ctx, _b: Building, ox: number, oy: number) {
  brush(c, ox, oy)(C.shadow, 7, 12, 8, 2);
}

export function drawStop(c: Ctx) {
  const r = brush(c, 0, 0);
  r(C.steelDark, 7, 14, 2, 28);
  r(C.steel, 7, 14, 1, 28);
  // Octagon
  for (let y = 0; y < 16; y++) {
    const cut = Math.max(0, 5 - y, y - 10);
    r(C.white, cut, y, 16 - cut * 2, 1);
    if (y > 0 && y < 15) r(y > 11 ? C.redDark : C.red, cut + 1, y, 14 - cut * 2, 1);
  }
  // S T O P, 3×5 each
  const glyphs = ['111100111001111', '111010010010010', '111101101101111', '111101111100100'];
  glyphs.forEach((g, i) => [...g].forEach((on, k) => on === '1' && r(C.white, [0, 4, 8, 12][i] + (k % 3) + (i < 2 ? 1 : 0), 5 + Math.floor(k / 3), 1, 1)));
}

/** Two cables that sag between two poles on the same row, `long` pixels apart. */
export const SAG = 9;
export function drawCables(c: Ctx, long: number) {
  c.fillStyle = C.cable;
  for (let x = 0; x < long; x++) {
    const t = (x + 0.5) / long;
    const y = Math.round(4 * SAG * t * (1 - t));
    c.fillRect(x, y, 1, 1);
    c.fillRect(x, y + 4, 1, 1);
  }
}
