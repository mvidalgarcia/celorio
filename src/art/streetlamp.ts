/** The black street lamps of the village, and the little iron gate of the narrow way between the chalets. */
import type { Building } from '../core/map.ts';

type Ctx = CanvasRenderingContext2D;

const C = { iron: '#2c2c38', ironLight: '#5c5c70', glass: '#f8ecb0', glassDark: '#d8c078', shadow: 'rgba(40,40,72,.25)', red: '#d03030', white: '#f8f8f0' };

const brush = (c: Ctx, ox: number, oy: number) => (color: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = color;
  c.fillRect(ox + x, oy + y, w, h);
};

/** Pixels of a lamp; `foot` is the middle of its base. */
export const LAMP = { width: 22, height: 60, foot: 6 };

/** What is on the ground: the rest stands over whoever walks behind it. */
export function drawLampBase(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  r(C.shadow, 6, 13, 9, 2);
}

export function drawLamp(c: Ctx) {
  const r = brush(c, 0, 0);
  r(C.iron, 3, 50, 7, 9);
  r(C.ironLight, 4, 51, 1, 7);
  r(C.iron, 4, 46, 5, 4);
  r(C.iron, 5, 4, 3, 43);
  r(C.ironLight, 5, 5, 1, 42);
  r(C.iron, 4, 26, 5, 2);
  // Arm and lantern
  r(C.iron, 5, 2, 13, 2);
  r(C.ironLight, 6, 2, 10, 1);
  r(C.iron, 8, 4, 2, 2);
  r(C.iron, 15, 4, 2, 2);
  r(C.iron, 12, 6, 8, 2);
  r(C.iron, 11, 8, 10, 2);
  r(C.glass, 12, 10, 8, 4);
  r(C.glassDark, 17, 10, 3, 4);
  r(C.iron, 13, 14, 6, 1);
}

/** Pixels of the lamp with three arms; `foot` is the middle of its base. */
export const TRIPLE = { width: 44, height: 84, foot: 22 };

/** The tall one of galvanised steel in the teardrop of El Bosque: two arms that open like a tulip and a third to the back. */
export function drawTripleLamp(c: Ctx) {
  const r = brush(c, 0, 0);
  const [steel, light, dark, head] = ['#8c9498', '#c4ccd0', '#606870', '#f0f4f4'];
  r(C.shadow, 19, 82, 13, 2);
  r(dark, 19, 78, 7, 5);
  r(steel, 21, 32, 3, 48);
  r(light, 21, 32, 1, 48);
  // The arm to the back, seen from behind its head
  r(dark, 22, 8, 1, 26);
  r(dark, 20, 2, 6, 7);
  r(steel, 21, 2, 3, 5);
  for (const side of [-1, 1]) {
    for (let y = 10; y < 36; y++) r(side < 0 ? light : steel, 22 + side * (3 + Math.round(((36 - y) / 26) ** 3 * 9)), y, 2, 1);
    const x = 22 + side * 16;
    r(dark, x - 4, 6, 9, 5);
    r(head, x - 3, 5, 7, 6);
    r(light, x - 3, 9, 7, 2);
  }
}

/** Its leaf, open against the wall, with the sign that leaves dogs out. 1 tile; one walks past it. */
export function drawWicket(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  r(C.shadow, 1, 11, 14, 2);
  for (let x = 2; x < 15; x += 2) r(C.ironLight, x, 0, 1, 10);
  r(C.iron, 1, 0, 14, 1);
  r(C.iron, 1, 5, 14, 1);
  r(C.iron, 1, 10, 14, 1);
  r(C.iron, 1, 0, 1, 12);
  r(C.iron, 14, 0, 1, 11);
  r(C.red, 6, 1, 5, 4);
  r(C.white, 7, 2, 3, 2);
}
