/** Inside the Peñamesada supermarket: fridges along the wall, rows of shelves, fruit and the checkout. */
import { PLANS } from '../core/interiors.ts';
import { CROWD, drawCharacter } from './character.ts';
import { write } from './lettering.ts';

type Ctx = CanvasRenderingContext2D;
type Rect = (color: string, x: number, y: number, w: number, h: number) => void;

const DARK = '#16121c';
const C = {
  wall: '#f4ecd4', wallDark: '#b8ac94', sign: '#1c5040', signDark: '#103428', white: '#fcfcf4', floor: '#e0dcd4', floorLight: '#ece8e0', floorDark: '#c8c4bc',
  steel: '#b4b8c4', steelLight: '#dce0e8', steelDark: '#787c8c', cold: '#c8e4f0', coldDark: '#88b0c8', ink: '#28242c', wood: '#a06c40', woodLight: '#c89058', woodDark: '#6c4428',
  red: '#d83c34', orange: '#f08c30', yellow: '#f8c828', blue: '#3c78d0', green: '#48a048', greenLight: '#8cc858', purple: '#8048a0', brown: '#885838', pink: '#f090a8',
  light: 'rgba(255,255,255,.35)', shadow: 'rgba(32,24,40,.25)', belt: '#383840', frame: '#7084a0', sky: '#98c8e0',
};
const GOODS = [C.red, C.yellow, C.blue, C.green, C.orange, C.white, C.purple, C.brown, C.pink, C.greenLight];
const TILE = 16;

export function drawMarketInside(c: Ctx) {
  const plan = PLANS.market;
  const [wide, high] = [plan[0].length * TILE, plan.length * TILE];
  const r: Rect = (color, x, y, w, h) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const end = high - TILE;
  const top = 3 * TILE;
  r(DARK, 0, 0, wide, high);

  for (let y = top; y < end; y += TILE)
    for (let x = TILE; x < wide - TILE; x += TILE) {
      r((x + y) % 32 ? C.floor : C.floorLight, x, y, TILE, TILE);
      r(C.floorDark, x, y + 15, TILE, 1);
      r(C.floorDark, x + 15, y, 1, TILE);
    }

  // Back wall, with its sign and the fridges
  r(C.wall, TILE, 0, wide - 2 * TILE, top);
  r(C.sign, TILE, 0, wide - 2 * TILE, 14);
  r(C.signDark, TILE, 13, wide - 2 * TILE, 1);
  write(r, 'PEÑAMESADA', C.white, Math.round(wide / 2) - 27, 4);
  for (let i = 0; i < 9; i++) fridge(r, TILE + 4 + i * 23, 17, i);
  counter(r, TILE + 214, 24, wide - TILE * 2 - 218);
  r(C.shadow, TILE, top, wide - 2 * TILE, 4);

  for (const x of [0, wide - TILE]) {
    r(C.wallDark, x, top, TILE, end - top);
    r(C.wall, x + 2, top, TILE - 4, end - top);
  }

  // Strip lights, shining on the floor
  for (const y of [6, 9, 12]) for (const x of [44, 156]) r(C.light, x, y * TILE + 4, 72, 3);

  plan.forEach((row, y) =>
    [...row].forEach((cell, x) => {
      const first = row[x - 1] !== cell;
      const [px, py] = [x * TILE, y * TILE];
      const length = (row.slice(x).match(/^(.)\1*/)?.[0].length ?? 1) * TILE;
      if (cell === 'g' && first) shelves(r, px, py, length);
      if (cell === 'v' && first) fruit(r, px, py, length);
      if (cell === 's') drawCharacter(c, px, py - 6, 'up', 0, CROWD[(x + y * 3) % CROWD.length]);
      if (cell === 'n') drawCharacter(c, px, py - 1, 'down', 0, { ...CROWD[1], shirt: C.sign, trousers: C.ink });
      if (cell === 'h' && first) checkout(r, px, py, length);
      if (cell === 'b') baskets(r, px, py);
    }));

  // Near wall: the shop window, seen from behind, and the door
  const door = plan.at(-1)!.indexOf('x') * TILE;
  r(C.wallDark, 0, end, wide, TILE);
  r(C.wall, 2, end + 2, wide - 4, TILE - 4);
  for (const [x, w] of [[24, 60], [104, 84]]) {
    r(C.frame, x, end, w, 7);
    r(C.sky, x + 2, end + 2, w - 4, 3);
  }
  r(C.sign, door - 2, end - 9, TILE + 4, 7); // doormat
  r(C.floorLight, door, end, TILE, TILE);
  r('#fff8d8', door, end + 8, TILE, 8);
  for (const x of [door - 4, door + TILE]) {
    r(C.frame, x, end - 2, 4, TILE + 2);
    r(C.steelLight, x + 1, end - 1, 1, TILE);
  }
}

/** Upright fridge with its glass door: milk, yoghurts, drinks. */
function fridge(r: Rect, x: number, y: number, n: number) {
  r(C.steelDark, x, y, 22, 31);
  r(C.steelLight, x + 1, y + 1, 20, 3);
  r(C.cold, x + 2, y + 5, 18, 22);
  for (let s = 0; s < 3; s++) {
    for (let i = 0; i < 5; i++) r([C.white, GOODS[(n * 3 + s) % GOODS.length], GOODS[(n + s * 2) % GOODS.length]][(i + n) % 3], x + 3 + (i * 7) / 2, y + 7 + s * 7, 3, 5);
    r(C.coldDark, x + 2, y + 12 + s * 7, 18, 1);
  }
  r(C.light, x + 4, y + 5, 3, 22);
  r(C.ink, x + 19, y + 14, 1, 7);
}

/** Cheese and cured meats, under glass. */
function counter(r: Rect, x: number, y: number, wide: number) {
  for (let i = 0; i < wide - 6; i += 9) {
    r(C.ink, x + 4 + i, y - 8, 1, 3);
    r(i % 2 ? C.brown : C.red, x + 2 + i, y - 5, 5, 7); // hanging hams and sausages
    r(C.pink, x + 3 + i, y - 4, 1, 4);
  }
  r(C.steelDark, x, y + 6, wide, 18);
  r(C.cold, x + 1, y + 7, wide - 2, 8);
  for (let i = 2; i < wide - 6; i += 7) r([C.yellow, C.white, C.pink, C.red][((i - 2) / 7) % 4], x + i, y + 10, 5, 4);
  r(C.white, x + 1, y + 16, wide - 2, 7);
}

/** Row of shelves, seen from the front, two tiles high. */
function shelves(r: Rect, x: number, y: number, wide: number) {
  const top = y - 13;
  r(C.shadow, x + 2, y + 13, wide + 1, 4);
  r(C.steelDark, x, top, wide, 28);
  r(C.steelLight, x, top, wide, 4);
  r(C.steel, x + 1, top + 1, wide - 2, 2);
  for (let s = 0; s < 3; s++) {
    const base = top + 11 + s * 8;
    r(C.ink, x + 1, base - 7, wide - 2, 7);
    for (let i = 0; i < wide - 6; i += 4) {
      // The same thing takes up several places in a row
      const kind = (Math.floor(i / 16) * 7 + s * 3 + x + y) % GOODS.length;
      const tall = 4 + ((kind * 5) % 3);
      r(GOODS[kind], x + 2 + i, base - tall, 3, tall);
      r(C.light, x + 2 + i, base - tall, 1, tall);
    }
    r(C.steelLight, x, base, wide, 1);
    for (let i = 5; i < wide - 6; i += 16) r(s % 2 ? C.yellow : C.white, x + i, base, 5, 1);
  }
}

/** Boxes of fruit and vegetables on a slope. */
function fruit(r: Rect, x: number, y: number, wide: number) {
  r(C.shadow, x + 2, y + 13, wide + 1, 4);
  r(C.woodDark, x, y - 8, wide, 23);
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < wide / TILE; i++) {
      const [bx, by] = [x + i * TILE + 1, y - 7 + row * 9];
      const color = [C.red, C.orange, C.green, C.yellow, C.greenLight, C.purple, C.orange, C.red, C.brown, C.yellow, C.green, C.pink][row * 6 + (i % 6)];
      r(C.woodLight, bx, by, 14, 8);
      r(C.woodDark, bx + 1, by + 1, 12, 6);
      for (let k = 0; k < 8; k++) {
        r(color, bx + 1 + (k % 4) * 3, by + 1 + Math.floor(k / 4) * 3, 3, 3);
        r(C.light, bx + 1 + (k % 4) * 3, by + 1 + Math.floor(k / 4) * 3, 1, 1);
      }
      r(C.white, bx + 4, by + 7, 5, 2);
    }
  r(C.wood, x, y + 11, wide, 4);
}

function checkout(r: Rect, x: number, y: number, wide: number) {
  r(C.shadow, x + 2, y + 13, wide + 1, 4);
  r(C.signDark, x, y + 2, wide, 13);
  r(C.sign, x + 1, y + 6, wide - 2, 8);
  r(C.steelLight, x, y, wide, 6);
  r(C.belt, x + 22, y + 1, wide - 26, 4);
  for (const [k, color] of [[28, C.red], [35, C.yellow], [43, C.green], [49, C.white]] as const) r(color, x + k, y - 2, 5, 5);
  // Till
  r(C.ink, x + 5, y - 5, 12, 8);
  r(C.cold, x + 7, y - 4, 8, 3);
  r(C.yellow, x + wide - 16, y + 8, 12, 3);
}

function baskets(r: Rect, x: number, y: number) {
  r(C.shadow, x + 2, y + 12, 13, 3);
  for (let i = 0; i < 4; i++) {
    r(C.sign, x + 1, y + 9 - i * 3, 14, 4);
    r(C.green, x + 1, y + 9 - i * 3, 14, 1);
  }
  r(C.ink, x + 3, y - 4, 1, 4);
  r(C.ink, x + 12, y - 4, 1, 4);
  r(C.ink, x + 3, y - 5, 10, 1);
}
