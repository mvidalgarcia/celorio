/** Personaje original de 16×20: boina, jersey de rayas y pantalón vaquero. */
import type { Direction } from '../core/actor.ts';

export const CHARACTER = { width: 16, height: 20 };
export const DIRECTIONS: Direction[] = ['down', 'up', 'left', 'right'];
/** Quieto, pie izquierdo, pie derecho. */
export const FRAMES = 3;

const C = {
  line: '#302838', hair: '#603820', skin: '#f8c8a0', skinDark: '#d89878',
  shirt: '#f8f8f0', jeans: '#405898', shoe: '#483028',
};

export type Look = { beret: string; beretLight: string; stripe: string };
/** Un color por jugador. El primero es el de siempre. */
export const LOOKS: Look[] = [
  { beret: '#284888', beretLight: '#4870b8', stripe: '#d84048' },
  { beret: '#a02838', beretLight: '#d05060', stripe: '#2868b8' },
  { beret: '#207048', beretLight: '#40a070', stripe: '#30a060' },
  { beret: '#c08018', beretLight: '#f0b840', stripe: '#e09020' },
  { beret: '#683090', beretLight: '#9860c8', stripe: '#8848c0' },
  { beret: '#c04080', beretLight: '#f078b0', stripe: '#e05898' },
  { beret: '#207888', beretLight: '#48b0c0', stripe: '#2898a8' },
  { beret: '#404048', beretLight: '#707080', stripe: '#505058' },
];

export function drawCharacter(
  c: CanvasRenderingContext2D, ox: number, oy: number, dir: Direction, frame: number, look: Look = LOOKS[0],
) {
  const mirror = dir === 'right';
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + (mirror ? CHARACTER.width - x - w : x), oy + y, w, h);
  };
  const side = dir === 'left' || dir === 'right';
  const bob = frame ? 1 : 0;

  // Sombra y piernas
  c.fillStyle = 'rgba(32,32,64,.28)';
  c.fillRect(ox + 3, oy + 18, 10, 2);
  if (side) {
    const s = frame === 0 ? 0 : frame === 1 ? 2 : -2;
    r(C.line, 5 - Math.max(0, s), 15, 6 + Math.abs(s), 4);
    r(C.jeans, 6 - Math.max(0, s), 15, 2, 2);
    r(C.jeans, 8 + Math.max(0, -s), 15, 2, 2);
    r(C.shoe, 5 - Math.max(0, s), 17, 3, 2);
    r(C.shoe, 8 + Math.max(0, -s), 17, 3, 2);
  } else {
    const [l, rr] = frame === 0 ? [4, 4] : frame === 1 ? [4, 2] : [2, 4];
    r(C.line, 4, 15, 4, l);
    r(C.line, 8, 15, 4, rr);
    r(C.jeans, 5, 15, 2, l - 2);
    r(C.jeans, 9, 15, 2, rr - 2);
    r(C.shoe, 5, 13 + l, 2, 2);
    r(C.shoe, 9, 13 + rr, 2, 2);
  }

  const y = bob;
  // Cuerpo
  r(C.line, side ? 4 : 3, 10 + y, side ? 8 : 10, 6 - y);
  r(C.shirt, side ? 5 : 4, 10 + y, side ? 6 : 8, 5 - y);
  r(look.stripe, side ? 5 : 4, 11 + y, side ? 6 : 8, 1);
  r(look.stripe, side ? 5 : 4, 13 + y, side ? 6 : 8, 1);
  if (side) r(C.skin, 7 + (frame === 1 ? 1 : frame === 2 ? -1 : 0), 13, 2, 2);
  else {
    r(C.line, 2, 11 + y, 2, 4);
    r(C.line, 12, 11 + y, 2, 4);
    r(C.skin, 3, 13 + (frame === 1 ? 0 : y), 1, 2);
    r(C.skin, 12, 13 + (frame === 2 ? 0 : y), 1, 2);
  }

  // Cabeza
  r(C.line, 2, 3 + y, 12, 7);
  r(C.line, 3, 2 + y, 10, 9);
  if (dir === 'down') {
    r(C.hair, 3, 4 + y, 10, 5);
    r(C.skin, 4, 5 + y, 8, 5);
    r(C.line, 5, 6 + y, 1, 2);
    r(C.line, 10, 6 + y, 1, 2);
    r(C.skinDark, 7, 8 + y, 2, 1);
  } else if (dir === 'up') {
    r(C.hair, 3, 4 + y, 10, 6);
  } else {
    r(C.hair, 6, 4 + y, 7, 6);
    r(C.skin, 3, 5 + y, 5, 5);
    r(C.line, 4, 6 + y, 1, 2);
    r(C.skinDark, 9, 6 + y, 2, 2);
  }
  // Boina
  r(C.line, 3, y, 10, 1);
  r(C.line, 1, 1 + y, 14, 4);
  r(look.beret, 2, 1 + y, 12, 3);
  r(look.beretLight, side ? 3 : 4, 1 + y, 5, 1);
}
