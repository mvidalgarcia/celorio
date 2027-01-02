/** Surfboard, on its own or with the character carrying it, paddling or riding a wave. */
import type { Direction } from '../core/actor.ts';
import { CHARACTER, drawCharacter, type Look } from './character.ts';

export const SURF_SIZE = { width: 32, height: 32 };
export type SurfPose = 'carry' | 'paddle' | 'ride';

type Ctx = CanvasRenderingContext2D;
type Rect = (color: string, x: number, y: number, w: number, h: number) => void;

const BOARD = { line: '#483028', deck: '#f8d848', light: '#f8f0a0', stripe: '#e05040' };
const LINE = '#302838';
const FOAM = '#f8f8f8';
const SPRAY = '#d8f0ff';
/** Where the character goes, so that the feet are where they would be on foot. */
const BODY = { x: 8, y: 7 };

const painter = (c: Ctx, ox: number, oy: number, mirror = false): Rect => (color, x, y, w, h) => {
  c.fillStyle = color;
  c.fillRect(ox + (mirror ? SURF_SIZE.width - x - w : x), oy + y, w, h);
};

/** Board seen with its nose up, or down if `flip`; `extra` pixels wider on each side. */
function upright(r: Rect, x: number, y: number, long: number, flip = false, extra = 0) {
  const half = (i: number) => (i === 0 ? 1 : i < 3 ? 2 : i < 6 ? 3 : i > long - 2 ? 2 : i > long - 4 ? 3 : 4);
  for (let i = 0; i < long; i++) {
    const h = half(i) + (i ? extra : 0);
    const row = y + (flip ? long - 1 - i : i);
    r(BOARD.line, x + 4 - h, row, h * 2, 1);
    if (i === 0 || i === long - 1) continue;
    r(BOARD.deck, x + 5 - h, row, h * 2 - 2, 1);
    if (h > 2) r(BOARD.light, x + 5 - h, row, 1, 1);
    if (h > 1) r(BOARD.stripe, x + 3, row, 2, 1);
  }
}

/** Board seen from the side, lying flat with its nose to the left. */
function flat(r: Rect, x: number, y: number, long: number) {
  r(BOARD.line, x + 2, y, long - 3, 1);
  r(BOARD.line, x, y + 1, long, 3);
  r(BOARD.line, x + 2, y + 4, long - 3, 1);
  r(BOARD.deck, x + 1, y + 1, long - 2, 3);
  r(BOARD.light, x + 2, y + 1, long - 5, 1);
  r(BOARD.stripe, x + 1, y + 2, long - 2, 1);
}

/** Stuck in the sand. */
export function drawParkedBoard(c: Ctx, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  r('rgba(32,32,64,.28)', 10, 26, 15, 3);
  upright(r, 12, 3, 25);
  r('#c4a070', 11, 27, 10, 2);
  r('#f4e0a4', 12, 27, 8, 1);
}

export function drawSurfer(c: Ctx, pose: SurfPose, ox: number, oy: number, dir: Direction, frame: number, look: Look) {
  const r = painter(c, ox, oy, dir === 'right');
  const person = (x: number, y: number, step: number, rows = CHARACTER.height) => {
    c.save();
    c.beginPath();
    c.rect(ox + (dir === 'right' ? SURF_SIZE.width - x - CHARACTER.width : x), oy + y, CHARACTER.width, rows);
    c.clip();
    drawCharacter(c, ox + (dir === 'right' ? SURF_SIZE.width - x - CHARACTER.width : x), oy + y, dir, step, look);
    c.restore();
  };
  if (pose === 'carry') carry(r, dir, frame, look, person);
  else if (pose === 'paddle') paddle(r, dir, frame, look);
  else ride(r, dir, frame, person);
}

type Person = (x: number, y: number, step: number, rows?: number) => void;

function carry(r: Rect, dir: Direction, frame: number, look: Look, person: Person) {
  const bob = frame ? 1 : 0;
  if (dir === 'left' || dir === 'right') {
    person(BODY.x, BODY.y, frame);
    flat(r, 3, 19 + bob, 26);
    r(LINE, 14, 17 + bob, 4, 5);
    r(look.skin, 15, 18 + bob, 2, 4);
    return;
  }
  // Under one arm, which is on the other side when seen from behind
  const x = dir === 'down' ? 20 : 4;
  if (dir === 'up') upright(r, x, 4 + bob, 22);
  person(BODY.x, BODY.y, frame);
  if (dir === 'down') upright(r, x, 4 + bob, 22);
  r(LINE, dir === 'down' ? 19 : 8, 19 + bob, 5, 4);
  r(look.skin, dir === 'down' ? 20 : 9, 20 + bob, 3, 2);
}

/** Lying on the board, paddling with the arms. */
function paddle(r: Rect, dir: Direction, frame: number, look: Look) {
  if (dir === 'left' || dir === 'right') {
    r('#3c7ccc', 2, 25, 28, 3);
    flat(r, 1, 21, 30);
    // Legs, body and raised head
    r(LINE, 19, 17, 10, 5);
    r(look.trousers, 19, 18, 7, 3);
    r(look.skin, 26, 18, 2, 3);
    r(LINE, 9, 15, 11, 7);
    r(look.shirt, 10, 16, 9, 5);
    if (look.stripe) for (const x of [12, 15]) r(look.stripe, x, 16, 1, 5);
    r(LINE, 3, 9, 10, 9);
    r(look.hair, 4, 10, 8, 7);
    r(look.skin, 4, 12, 4, 5);
    r(LINE, 5, 13, 1, 2);
    if (look.beret) {
      r(LINE, 2, 8, 12, 4);
      r(look.beret.color, 3, 9, 10, 2);
      r(look.beret.light, 4, 9, 4, 1);
    } else r(look.hairLight, 6, 10, 3, 1);
    // Near arm: resting, reaching forward, pulling back
    const hand = [9, 4, 15][frame];
    const [from, to] = [Math.min(hand, 11), Math.max(hand + 3, 14)];
    r(LINE, from - 1, 19, to - from + 2, 4);
    r(look.skin, from, 20, to - from, 2);
    r(LINE, hand - 1, 22, 5, 3);
    r(look.skin, hand, 22, 3, 2);
    r(frame ? FOAM : SPRAY, hand - 2, 25, 7, 1);
    r(SPRAY, 28, 26, 3, 1);
    return;
  }
  const up = dir === 'up';
  r('#3c7ccc', 9, 3, 14, 28);
  upright(r, 12, 0, 31, !up, 2);
  // From above: `row` counts from the nose
  const row = (y: number, h: number) => (up ? y : SURF_SIZE.height - y - h);
  const b = (color: string, x: number, y: number, w: number, h: number) => r(color, x, row(y, h), w, h);
  b(LINE, 12, 19, 8, 10);
  b(look.trousers, 13, 19, 2, 8);
  b(look.trousers, 17, 19, 2, 8);
  b(look.skin, 13, 27, 2, 1);
  b(look.skin, 17, 27, 2, 1);
  b(LINE, 11, 12, 10, 9);
  b(look.shirt, 12, 13, 8, 7);
  if (look.stripe) for (const y of [15, 17]) b(look.stripe, 12, y, 8, 1);
  // Arms take turns
  const [l, rr] = [[13, 13], [8, 16], [16, 8]][frame];
  for (const [x, y] of [[8, l], [21, rr]]) {
    b(LINE, x - 1, Math.min(y, 13) - 1, 5, Math.abs(y - 13) + 5);
    b(look.skin, x, Math.min(y, 13), 3, Math.abs(y - 13) + 3);
    b(frame ? FOAM : SPRAY, x - 2, y - 2, 6, 1);
  }
  const head = up ? 5 : 17;
  r(LINE, 11, head, 10, 10);
  r(look.hair, 12, head + 1, 8, 8);
  if (!up) {
    r(look.skin, 12, head + 4, 8, 5);
    r(LINE, 13, head + 5, 1, 2);
    r(LINE, 18, head + 5, 1, 2);
  }
  if (look.beret) {
    r(LINE, 10, head - 1, 12, 5);
    r(look.beret.color, 11, head, 10, 3);
    r(look.beret.light, 13, head, 4, 1);
  } else r(look.hairLight, 14, head + 1, 3, 1);
}

/** Standing on the board, with the wave behind. */
function ride(r: Rect, dir: Direction, frame: number, person: Person) {
  const s = frame === 2 ? 1 : 0;
  if (dir === 'left' || dir === 'right') {
    // Spray from the tail
    r(SPRAY, 24, 21 - s, 7, 6);
    r(FOAM, 27, 18 + s, 4, 5);
    r(FOAM, 25, 25, 6, 3);
    r(FOAM, 23, 19 - s, 2, 2);
    flat(r, 2, 23, 27);
    r(FOAM, 6, 28, 21, 1);
    r(SPRAY, 2 + s, 29, 16, 1);
    person(BODY.x, 6, 1, 19);
    return;
  }
  r(SPRAY, 6, 16 + s, 20, 7);
  r(FOAM, 4 + s, 19, 6, 6);
  r(FOAM, 22 - s, 19, 6, 6);
  upright(r, 12, 10, 21, dir === 'down');
  person(BODY.x, 4, 0, 19);
  r(FOAM, 9, 28 + s, 3, 2);
  r(FOAM, 20, 28 - s, 3, 2);
}
