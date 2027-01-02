/** Dogs that go for a walk with the neighbours. */
import type { Direction } from '../core/actor.ts';

export const DOG = { width: 16, height: 14 };
export const COATS = [
  { coat: '#b87840', dark: '#885020', light: '#d89c60' },
  { coat: '#f0ece0', dark: '#b8b0a0', light: '#ffffff' },
  { coat: '#484450', dark: '#282830', light: '#686470' },
];

export function drawDog(c: CanvasRenderingContext2D, ox: number, oy: number, dir: Direction, frame: number, look: (typeof COATS)[number]) {
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + (dir === 'right' ? DOG.width - x - w : x), oy + y, w, h);
  };
  const line = '#302838';
  r('rgba(32,32,64,.28)', 3, 12, 10, 2);
  if (dir === 'left' || dir === 'right') {
    const s = frame === 1 ? 1 : 0;
    for (const x of [4 - s, 6 + s, 10 - s, 12 + s]) r(look.dark, x, 10, 1, 3);
    r(line, 3, 5, 11, 6);
    r(look.coat, 4, 6, 9, 4);
    r(look.light, 5, 6, 7, 1);
    r(line, 13, frame ? 2 : 3, 2, 4);
    r(look.coat, 13, frame ? 3 : 4, 1, 3);
    r(line, 0, 2, 7, 6);
    r(look.coat, 1, 3, 5, 4);
    r(look.dark, 4, 2, 2, 4);
    r(line, 0, 5, 1, 1);
    r(line, 2, 4, 1, 1);
    r('#d84048', 6, 6, 1, 3);
    return;
  }
  const front = dir === 'down';
  for (const [x, lift] of [[5, frame === 1 ? 1 : 0], [9, frame === 2 ? 1 : 0]]) r(look.dark, x, 10 - lift, 2, 3);
  r(line, 4, 4, 8, 7);
  r(look.coat, 5, 5, 6, 5);
  r(look.light, 6, 5, 4, 1);
  r(line, 4, front ? 2 : 1, 8, 6);
  r(look.coat, 5, front ? 3 : 2, 6, 4);
  for (const x of [4, 11]) r(look.dark, x, front ? 2 : 1, 1, 4);
  if (front) {
    r(line, 6, 4, 1, 1);
    r(line, 9, 4, 1, 1);
    r(line, 7, 6, 2, 1);
    r('#d84048', 5, 8, 6, 1);
  } else {
    r('#d84048', 5, 7, 6, 1);
    r(look.light, 7, frame === 1 ? 7 : 8, 2, 3);
  }
}
