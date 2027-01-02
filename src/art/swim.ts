/** Someone swimming: head and shoulders out of the water, and the arms taking turns. */
import type { Direction } from '../core/actor.ts';
import { drawCharacter, type Look } from './character.ts';

export const SWIM_SIZE = { width: 28, height: 24 };
const LINE = '#302838';
const FOAM = '#f0faff';
const SPRAY = '#a8d8f8';

export function drawSwimmer(c: CanvasRenderingContext2D, ox: number, oy: number, dir: Direction, frame: number, look: Look) {
  const mirror = dir === 'right';
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + (mirror ? SWIM_SIZE.width - x - w : x), oy + y, w, h);
  };
  const side = dir === 'left' || dir === 'right';
  const low = look.small ? 3 : 0;
  const line = 16; // where the water reaches

  // Wake, and the feet kicking
  if (frame && side) {
    r(FOAM, 20, line, 3, 1);
    r(SPRAY, 22, line + 1, 5, 1);
    r(FOAM, 23, line - (frame === 1 ? 2 : 1), 2, 2);
  } else if (frame && dir === 'up') {
    r(SPRAY, 11, 20, 6, 2);
    r(FOAM, frame === 1 ? 11 : 15, 19, 2, 2);
  }
  // Far arm of the strokes up and down: one forward, the other under water
  const arm = (x: number, y: number, high: number) => {
    r(LINE, x - 1, y - 1, 5, high + 2);
    r(look.skin, x, y, 3, high);
    r(FOAM, x - 1, y + high, 5, 1);
  };
  if (!side && frame) {
    const x = (frame === 1) === (dir === 'up') ? 20 : 5;
    arm(x, dir === 'up' ? 5 : 12, dir === 'up' ? 9 : 6);
    r(SPRAY, x === 20 ? 5 : 20, line, 4, 1);
  }
  c.save();
  c.beginPath();
  c.rect(ox, oy, SWIM_SIZE.width, line);
  c.clip();
  drawCharacter(c, ox + 6, oy + 3 - low + (frame === 2 ? 1 : 0), dir, 0, look);
  c.restore();
  if (side && frame) {
    // Near arm: reaching ahead, or pulling back
    if (frame === 1) {
      r(LINE, 1, 11, 9, 4);
      r(look.skin, 2, 12, 8, 2);
      r(FOAM, 0, 15, 4, 1);
    } else {
      r(LINE, 13, 12, 8, 4);
      r(look.skin, 13, 13, 7, 2);
      r(FOAM, 18, 15, 4, 1);
    }
  }
  r(FOAM, 7, line, 14, 1);
  r(SPRAY, 9, line + 1, 10, 1);
  r(SPRAY, 11, line + 3, 6, 1);
}
