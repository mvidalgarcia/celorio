/** Wayside stone cross: four worn steps, a pedestal and the cross, with orange lichen. */
import type { Building } from '../core/map.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  line: '#5c5850', light: '#d4d0c0', stone: '#b4b0a0', shade: '#8c887c', dark: '#706c64',
  lichen: '#d89840', lichenDark: '#b07430', moss: '#6c9c48', shadow: 'rgba(40,40,72,.25)',
};

/** Draws the whole monument, 3×3 tiles, with its top-left corner at (ox, oy). The grass shows around it. */
export function drawCross(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };

  // Steps, from the widest to the narrowest: top seen from above and front face
  const step = (x: number, top: number, front: number, seams: number[]) => {
    const w = 48 - x * 2;
    r(C.line, x, top, w, front - top + 5);
    r(C.stone, x + 1, top + 1, w - 2, front - top - 1);
    r(C.light, x + 1, front - 2, w - 2, 2);
    r(C.shade, x + 1, front, w - 2, 4);
    for (const s of seams) r(C.dark, s, front, 1, 4);
  };
  step(0, 33, 43, [13, 28, 38]);
  step(5, 31, 38, [18, 33]);
  step(10, 29, 33, [22, 30]);
  step(14, 26, 28, [26]);
  r(C.shadow, 30, 27, 3, 5);

  // Pedestal
  r(C.line, 18, 17, 12, 14);
  r(C.stone, 19, 18, 10, 12);
  r(C.light, 19, 18, 10, 2);
  r(C.shade, 27, 20, 2, 10);
  r(C.shade, 22, 22, 3, 4);
  r(C.lichen, 19, 25, 2, 4);
  r(C.lichen, 25, 20, 2, 3);
  r(C.lichenDark, 21, 28, 4, 1);

  // Cross
  r(C.line, 21, 0, 6, 18);
  r(C.line, 15, 3, 18, 6);
  r(C.stone, 22, 1, 4, 17);
  r(C.stone, 16, 4, 16, 4);
  r(C.light, 22, 1, 4, 1);
  r(C.light, 16, 4, 6, 1);
  r(C.light, 26, 4, 6, 1);
  r(C.shade, 25, 1, 1, 17);
  r(C.shade, 16, 7, 16, 1);
  r(C.lichen, 22, 2, 2, 3);
  r(C.lichen, 17, 5, 3, 2);
  r(C.lichenDark, 29, 5, 2, 2);

  // Moss and grass growing in the joints
  for (const [x, y, w] of [[2, 41, 4], [36, 42, 5], [8, 37, 3], [34, 36, 4], [12, 32, 2]]) r(C.moss, x, y, w, 1);
  for (const x of [2, 10, 22, 33, 43]) {
    r(C.moss, x, 45, 1, 3);
    r(C.moss, x + 2, 44, 1, 4);
  }
}
