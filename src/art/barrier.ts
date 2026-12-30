/** Way into the El Bosque estate: a car barrier, always up, and the sign that keeps out whoever does not live there. */
import type { Building } from '../core/map.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  box: '#5c6064', boxLight: '#84888c', boxDark: '#3c4044', cap: '#b4b8bc', orange: '#f08828', orangeDark: '#b85c18',
  arm: '#f8f8f4', armShade: '#c0c4c8', red: '#d83038', redDark: '#a02030', grey: '#c4c8cc', ink: '#28242c',
  post: '#8c9498', postDark: '#606870', shadow: 'rgba(40,40,72,.25)',
};

const brush = (c: Ctx, ox: number, oy: number) => (color: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = color;
  c.fillRect(ox + x, oy + y, w, h);
};

/** The barrier, 1×5 tiles: its motor box at the bottom and the arm pointing at the sky. */
export function drawBarrier(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  r(C.shadow, 3, 76, 13, 3);
  // Arm, with its red bands
  r(C.armShade, 5, 1, 4, 60);
  r(C.arm, 5, 1, 3, 60);
  for (const y of [6, 22, 38]) {
    r(C.redDark, 5, y, 4, 6);
    r(C.red, 5, y, 3, 6);
  }
  r(C.ink, 5, 0, 4, 1);
  // Motor box
  r(C.boxDark, 3, 57, 11, 21);
  r(C.box, 4, 57, 9, 20);
  r(C.boxLight, 4, 57, 2, 20);
  r(C.cap, 4, 54, 9, 3);
  r(C.cap, 5, 53, 7, 1);
  r(C.boxDark, 7, 68, 5, 1);
  r(C.orangeDark, 4, 57, 7, 8);
  r(C.orange, 4, 57, 6, 7);
}

/** No entry except for residents, and a warning that cars get towed. 1×3 tiles. */
export function drawNoEntry(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  r(C.shadow, 6, 45, 9, 2);
  r(C.post, 7, 12, 2, 34);
  r(C.postDark, 8, 12, 1, 34);
  const disc = (cy: number) => {
    for (const [radius, color] of [[7, C.red], [5, C.grey]] as const)
      for (let y = -radius; y < radius; y++) {
        const half = Math.round(Math.sqrt(radius * radius - (y + 0.5) ** 2));
        r(color, 8 - half, cy + y, half * 2, 1);
      }
  };
  disc(7);
  disc(20);
  // Plate with the tow truck
  r(C.ink, 1, 16, 14, 8);
  r(C.arm, 2, 17, 12, 6);
  r(C.ink, 3, 20, 4, 2);
  r(C.ink, 6, 18, 1, 2);
  r(C.ink, 8, 19, 5, 2);
  r(C.ink, 9, 18, 3, 1);
  // «Excepto residentes»
  r(C.ink, 1, 28, 14, 5);
  r(C.arm, 2, 29, 12, 3);
  for (const x of [3, 5, 8, 10, 12]) r(C.ink, x, 30, 1, 1);
}
