/** Cars and vans as seen in the village, from a bit above. */
import type { Direction } from '../core/actor.ts';
import type { Building } from '../core/map.ts';
import { hash } from '../core/route.ts';

export const CAR = { width: 46, height: 46 };
type Model = { body: string; light: string; dark: string; van?: boolean; stripe?: string };

export const CARS: Model[] = [
  { body: '#f4f4f0', light: '#ffffff', dark: '#b8bcc4' },
  { body: '#9aa2ac', light: '#c0c8d0', dark: '#686f7a' },
  { body: '#c83c38', light: '#e86858', dark: '#882428' },
  { body: '#f0ece0', light: '#ffffff', dark: '#b4b0a8', van: true, stripe: '#3878b8' },
  { body: '#3c5c98', light: '#6484c0', dark: '#243c68' },
  { body: '#404450', light: '#686c7c', dark: '#24262e' },
  { body: '#4c8060', light: '#70a884', dark: '#2c5440' },
  { body: '#e8b838', light: '#f8dc78', dark: '#a87c18', van: true, stripe: '#284888' },
];
const WHITE = CARS[0];

const C = { line: '#282830', tyre: '#282830', hub: '#a8a8b0', glass: '#486078', glassLight: '#90b0c8', lamp: '#fff0a0', rear: '#e02838', plate: '#f4f4f4', shadow: 'rgba(32,32,64,.28)' };

/** Draws it inside a CAR frame, with its middle in the middle. */
export function drawCar(c: CanvasRenderingContext2D, ox: number, oy: number, dir: Direction, model: Model) {
  const mirror = dir === 'right';
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + (mirror ? CAR.width - x - w : x), oy + y, w, h);
  };
  const { body, light, dark, van } = model;
  if (dir === 'left' || dir === 'right') {
    r(C.shadow, 2, 31, 42, 4);
    // Cabin, row by row: the windscreen slopes, and so does the back unless it is a van
    const top = van ? 8 : 11;
    const high = 22 - top;
    for (let i = 0; i < high; i++) {
      const from = (van ? 6 : 8) + Math.round((high - i) * (van ? 0.4 : 0.8));
      const to = van ? 43 : 42 - Math.round((high - i) * 0.5);
      r(C.line, from - 1, top + i, to - from + 2, 1);
      r(i < 2 ? light : body, from, top + i, to - from, 1);
      if (i < 4) continue;
      const back = van ? 21 : to - 3;
      r(C.glass, from + 1, top + i, back - from - 1, 1);
      if (i < high - 1) r(C.glassLight, from + 1, top + i, 3, 1);
      if (!van) r(body, 24, top + i, 2, 1);
    }
    r(C.line, van ? 11 : 17, top - 1, van ? 31 : 19, 1);
    // Body, with rounded ends
    r(C.line, 2, 21, 42, 11);
    r(C.line, 1, 23, 44, 8);
    r(body, 2, 23, 42, 7);
    r(body, 3, 22, 40, 1);
    r(light, 4, 22, 38, 1);
    r(dark, 2, 28, 42, 3);
    r(dark, van ? 21 : 24, 22, 1, 8);
    r(C.line, van ? 17 : 26, 24, 3, 1);
    if (model.stripe) r(model.stripe, 23, 17, 19, 3);
    r(C.lamp, 2, 24, 3, 2);
    r(C.rear, 42, 24, 2, 3);
    for (const x of [7, 32]) {
      r(C.tyre, x, 28, 7, 5);
      r(C.tyre, x + 1, 27, 5, 7);
      r(C.hub, x + 2, 29, 3, 3);
    }
    return;
  }
  const front = dir === 'down';
  r(C.shadow, 12, 38, 24, 4);
  r(C.tyre, 12, 9, 2, 8);
  r(C.tyre, 32, 9, 2, 8);
  r(C.tyre, 12, 33, 4, 8);
  r(C.tyre, 30, 33, 4, 8);
  // Long body seen from above, and its near end
  r(C.line, 15, 3, 16, 1);
  r(C.line, 13, 4, 20, 35);
  r(C.line, 12, 6, 22, 31);
  r(body, 14, 4, 18, 34);
  r(body, 13, 6, 20, 30);
  r(light, 14, 6, 1, 24);
  r(dark, 32, 7, 1, 24);
  for (const x of [10, 34]) r(C.line, x, front ? 24 : 14, 2, 3); // mirrors
  const roof = van ? (front ? 5 : 11) : front ? 9 : 13;
  const deep = van ? 20 : 13;
  const glass = (y: number, h: number) => {
    r(C.glass, 15, y, 16, h);
    r(C.glassLight, 16, y, 5, h - 1);
  };
  if (front) {
    if (!van) glass(roof - 3, 3);
    glass(roof + deep, 6);
    r(dark, 15, 32, 16, 1);
  } else {
    glass(roof - 4, 4);
    glass(roof + deep, van ? 7 : 5);
  }
  r(body, 15, roof, 16, deep);
  r(light, 15, roof, 16, 2);
  if (model.stripe) r(model.stripe, 15, roof + 6, 16, 3);
  r(dark, 15, roof + deep - 1, 16, 1);
  r(dark, 13, 34, 20, 4);
  r(C.line, 14, 38, 18, 1);
  for (const x of [14, 28]) r(front ? C.lamp : C.rear, x, 32, 4, 3);
  r(C.plate, 19, 35, 8, 2);
}

/** A parked car, in the middle of its bay. */
export function drawParkedCar(c: CanvasRenderingContext2D, b: Building, ox: number, oy: number, tile: number) {
  const ways: Direction[] = b.kind === 'parked' ? ['up', 'down'] : ['left', 'right'];
  const white = b.kind === 'whitecar';
  const [x, y] = [(b.rows[0].length * tile - CAR.width) / 2, (b.rows.length * tile - CAR.height) / 2];
  drawCar(c, ox + x, oy + y, ways[hash(b.x, b.y + 1) < 0.5 ? 0 : 1], white ? WHITE : CARS[Math.floor(hash(b.y, b.x) * CARS.length)]);
}
