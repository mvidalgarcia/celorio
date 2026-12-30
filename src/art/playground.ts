/** Playground below the sports court: a climbing frame with two towers and yellow slides, a spring rider and benches. */
import type { Building } from '../core/map.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  red: '#d83038', redDark: '#a02030', blue: '#2868c8', blueDark: '#1c4890', blueLight: '#68a0e8',
  yellow: '#f8c020', yellowDark: '#c88c18', yellowLight: '#fce078', cream: '#f0dcb0', creamDark: '#c8b080',
  black: '#303038', pink: '#f0a0c0', steel: '#a8b0b8', wood: '#a87848', woodDark: '#704c30',
  shadow: 'rgba(24,24,40,.3)', maroon: '#7c4438', maroonDark: '#6c3830', green: '#44705c', greenDark: '#385f4e',
};

const brush = (c: Ctx, ox: number, oy: number) => (color: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = color;
  c.fillRect(ox + x, oy + y, w, h);
};

/** Rubber floor, with green waves over maroon that run on from one tile to the next. */
export function drawRubber(c: Ctx, x: number, y: number, px: number, py: number, tile: number) {
  const r = brush(c, px, py);
  for (let v = 0; v < tile; v++)
    for (let u = 0; u < tile; u++) {
      const [mx, my] = [x * tile + u, y * tile + v];
      const green = Math.sin(mx / 21) * 14 + Math.sin(mx / 9.5) * 4 + (my % 96) - 48;
      const speck = (mx * 7 + my * 13 + ((mx * my) % 11)) % 29 === 0;
      r(Math.abs(green) < 22 ? (speck ? C.greenDark : C.green) : speck ? C.maroonDark : C.maroon, u, v, 1, 1);
    }
}

/** The whole frame, 7×5 tiles, with its top-left corner at (ox, oy). */
export function drawFrame(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  const post = (x: number, top: number, bottom: number) => {
    r(C.red, x, top, 3, bottom - top);
    r(C.redDark, x + 2, top, 1, bottom - top);
  };
  const rails = (x: number, y: number, w: number, h: number) => {
    r(C.blue, x, y, w, 2);
    r(C.blue, x, y + h - 2, w, 2);
    for (let i = 0; i < w; i += 3) r(C.blue, x + i, y, 1, h);
  };
  /** Slide going down sideways, between two heights, that levels out at both ends. */
  const slide = (from: number, to: number, top: number, bottom: number) => {
    const length = Math.abs(to - from);
    for (let i = 0; i < length; i++) {
      const t = i / (length - 1);
      const y = Math.round(top + (bottom - top) * t * t * (3 - 2 * t));
      const x = from + Math.sign(to - from) * i;
      r(C.yellowDark, x, y, 1, 11);
      r(C.yellow, x, y, 1, 8);
      r(C.yellowLight, x, y + 2, 1, 3);
    }
  };

  // Shadows on the floor
  r(C.shadow, 3, 72, 34, 4);
  r(C.shadow, 34, 68, 46, 6);
  r(C.shadow, 78, 64, 32, 5);

  // Back posts
  for (const [x, top] of [[36, 16], [54, 16], [66, 26], [78, 16], [90, 14]]) post(x, top, 62);

  // Sloping panels up to each tower
  for (let i = 0; i < 14; i++) {
    const y = 36 + Math.floor(i / 2);
    r(C.cream, 57 + i, y, 1, 14);
    r(C.blue, 57 + i, y - 2, 1, 2);
    r(C.blueDark, 57 + i, y + 14, 1, 2);
    const up = 43 - Math.floor(i / 2);
    r(C.creamDark, 69 + i, up, 1, 14);
    r(C.blue, 69 + i, up - 2, 1, 2);
    r(C.blueDark, 69 + i, up + 14, 1, 2);
  }

  // Low platform in the middle, with its steps
  r(C.black, 58, 57, 21, 3);
  rails(59, 45, 19, 13);
  r(C.steel, 62, 63, 13, 3);
  r(C.black, 62, 66, 13, 2);

  // Tower on the right
  r(C.black, 78, 43, 16, 3);
  rails(79, 29, 14, 14);
  slide(94, 111, 38, 60);

  // Tower on the left, under its roof
  r(C.blue, 38, 27, 18, 21);
  r(C.blueDark, 38, 46, 18, 3);
  for (let y = 0; y < 8; y++) {
    const half = [2, 3, 4, 4, 4, 4, 3, 2][y];
    r(y < 4 ? C.steel : C.creamDark, 48 - half, 32 + y, half * 2, 1);
  }
  r(C.black, 38, 49, 18, 2);
  r(C.blue, 38, 60, 18, 2);
  r(C.cream, 38, 62, 18, 7);
  r(C.blueDark, 38, 69, 18, 2);
  slide(36, 1, 40, 62);
  r(C.blue, 17, 62, 2, 12);

  // Front posts
  for (const [x, bottom] of [[34, 74], [56, 74], [70, 72], [92, 68]]) post(x, x === 34 || x === 56 ? 16 : 24, bottom);

  // Roof: a pyramid seen from the front
  for (let y = 0; y < 15; y++) {
    const half = 4 + y;
    r(C.yellow, 46 - half, 2 + y, half, 1);
    r(C.yellowDark, 46, 2 + y, half, 1);
    r(C.yellowLight, 46 - half, 2 + y, 2, 1);
  }
  r(C.yellowDark, 27, 17, 38, 2);
}

/** Two-seat spring rider, on one tile. */
export function drawSpringer(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  r(C.shadow, 2, 13, 12, 3);
  for (let y = 9; y < 14; y += 2) {
    r(C.steel, 6, y, 5, 1);
    r(C.black, 6, y + 1, 5, 1);
  }
  r(C.blueDark, 2, 7, 12, 3);
  r(C.blueLight, 2, 6, 12, 2);
  r(C.pink, 3, 3, 10, 4);
  r(C.steel, 5, 1, 1, 3);
  r(C.steel, 10, 1, 1, 3);
  r(C.steel, 5, 1, 6, 1);
}

/** Wooden bench, 2×1 tiles. */
export function drawBench(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  r(C.shadow, 3, 12, 27, 3);
  for (const x of [5, 25]) r(C.black, x, 3, 2, 11);
  for (const y of [2, 5, 9]) {
    r(C.wood, 2, y, 28, 2);
    r(C.woodDark, 2, y + 1, 28, 1);
  }
}
