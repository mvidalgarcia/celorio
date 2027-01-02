/** Inside the Chiki Bar: the counter with its shelves of bottles, a few tables and the dining room behind its glass. */
import { PLANS } from '../core/interiors.ts';
import { CROWD, drawCharacter, type Look } from './character.ts';
import { write } from './lettering.ts';

type Ctx = CanvasRenderingContext2D;
type Rect = (color: string, x: number, y: number, w: number, h: number) => void;

const DARK = '#16121c';
const C = {
  wall: '#f4eee0', wallShade: '#d8cfbc', wallDark: '#b8ac98', stone: '#b0a088', stoneLight: '#ccbea4', stoneDark: '#8c7c68', seam: '#6c6050',
  floor: '#b88458', floorLight: '#c89468', floorDark: '#94643c', tile: '#c87850', tileLight: '#d88c60', tileDark: '#a05c38',
  wood: '#5c3424', woodLight: '#885038', woodTop: '#a86c44', woodDark: '#381c14', ink: '#28242c', steel: '#b0b4bc', steelLight: '#dce0e4', steelDark: '#686c78',
  cider: '#3c7c48', ciderLight: '#78b068', red: '#b83038', redLight: '#e06060', amber: '#d89038', white: '#fcfaf2', shade: '#d4d0c8', green: '#348048', sky: '#98c8e0',
  board: '#2c3c38', chalk: '#e0e8e0', leaf: '#4c9848', leafDark: '#2c6c38', pot: '#c05830', glow: 'rgba(255,224,150,.16)', light: 'rgba(255,248,214,.3)', shadow: 'rgba(32,24,40,.3)',
};
const TILE = 16;

export function drawBarInside(c: Ctx) {
  const plan = PLANS.chiki;
  const [wide, high] = [plan[0].length * TILE, plan.length * TILE];
  const r: Rect = (color, x, y, w, h) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const end = high - TILE;
  const top = 3 * TILE;
  const divide = 12 * TILE;
  r(DARK, 0, 0, wide, high);

  // Boards in the bar, clay tiles in the dining room
  for (let y = top, i = 0; y < end; y += 8, i++)
    for (let x = TILE - (i % 2) * 20; x < divide + TILE; x += 40) {
      const from = Math.max(TILE, x);
      const to = Math.min(divide + TILE, x + 40);
      r((x + y * 3) % 5 < 2 ? C.floorLight : C.floor, from, y, to - from, 8);
      r(C.floorDark, from, y + 7, to - from, 1);
      r(C.floorDark, to - 1, y, 1, 8);
    }
  for (let y = top; y < end; y += 16)
    for (let x = divide + TILE; x < wide - TILE; x += 16) {
      r((x + y) % 32 ? C.tile : C.tileLight, x, y, 16, 16);
      r(C.tileDark, x, y + 15, 16, 1);
      r(C.tileDark, x + 15, y, 1, 16);
    }

  // Back wall, with its plinth of stone
  r(C.wall, TILE, 0, wide - 2 * TILE, top);
  r(C.wood, 0, 0, wide, 4);
  for (let x = 20; x < wide - 16; x += 26) r(C.woodDark, x, 0, 6, 7);
  for (let y = 36, i = 0; y < top; y += 6, i++)
    for (let x = TILE - (i % 2) * 6; x < wide - TILE; x += 12) {
      const from = Math.max(TILE, x);
      const to = Math.min(wide - TILE, x + 12);
      r(C.seam, from, y, to - from, 6);
      r((x + y) % 7 < 3 ? C.stone : C.stoneLight, from, y, to - from - 1, 5);
    }
  r(C.shadow, TILE, top, wide - 2 * TILE, 4);

  shelves(r, 24);
  chalkboard(r, 136);
  kitchenDoor(r, 168);
  for (const [x, sea] of [[222, true], [262, false], [302, true]] as const) picture(r, x, sea);

  // Whoever is behind the counter, and the counter
  const waiter: Look = { ...CROWD[1], shirt: '#282830', trousers: '#282830' };
  drawCharacter(c, 5 * TILE, top - 2, 'down', 0, waiter);
  drawCharacter(c, 9 * TILE, top - 2, 'down', 0, { ...CROWD[2], shirt: '#282830', trousers: '#282830' });
  counter(r, TILE, 4 * TILE - 4, 10 * TILE);

  // Side walls seen from above, and the one between both rooms, with its wide opening
  for (const x of [0, wide - TILE]) {
    r(C.wallDark, x, top, TILE, end - top);
    r(C.wall, x + 2, top, TILE - 4, end - top);
  }
  // The dining room looks out through glass
  for (let y = top + 8; y < end - 12; y += 30) {
    r(C.wood, wide - TILE, y, 6, 24);
    r(C.sky, wide - TILE + 2, y + 2, 2, 20);
  }
  plan.forEach((row, y) => {
    if (y < 3 || y === plan.length - 1 || row[12] !== '#') return;
    r(C.wood, divide, y * TILE, TILE, TILE);
    r(C.woodLight, divide + 2, y * TILE, TILE - 4, TILE);
    if (plan[y + 1][12] === '#') return;
    r(C.woodDark, divide, y * TILE + 12, TILE, 4);
    r(C.shadow, divide, (y + 1) * TILE, TILE, 3);
  });

  // Light from the windows of the front
  c.fillStyle = C.light;
  for (const x of [30, 130, 216, 262, 308])
    for (let i = 0; i < 26; i++) c.fillRect(x - Math.floor(i / 2), end - 1 - i, 26, 1);

  plan.forEach((row, y) =>
    [...row].forEach((cell, x) => {
      if (cell === 'o') stool(c, r, x * TILE, y * TILE, x === 4 ? CROWD[0] : x === 8 ? CROWD[4] : null);
      if (cell === 't' && row[x - 1] !== 't') table(c, r, x * TILE, y * TILE, x > 12);
      if (cell === 'p') plant(r, x * TILE, y * TILE);
    }));

  // Lamps of warm light over the counter
  for (const x of [48, 96, 144]) {
    r(C.ink, x, 4, 1, 12);
    r(C.cider, x - 4, 16, 9, 4);
    r(C.amber, x - 2, 20, 5, 2);
    c.fillStyle = C.glow;
    for (let i = 0; i < 40; i += 2) c.fillRect(x - 5 - i / 2, 22 + i, 11 + i, 2);
  }

  // Near wall, and the light of the street at the door
  const door = plan.at(-1)!.indexOf('x') * TILE;
  r(C.wallDark, 0, end, wide, TILE);
  r(C.wall, 2, end + 2, wide - 4, TILE - 4);
  for (const [x, w] of [[22, 42], [118, 46], [212, 124]]) {
    r(C.wood, x, end, w, 7);
    r(C.sky, x + 2, end + 2, w - 4, 3);
  }
  r(C.stoneLight, door, end, TILE, TILE);
  r('#fff8d8', door, end + 8, TILE, 8);
  for (const x of [door - 4, door + TILE]) {
    r(C.woodDark, x, end - 2, 4, TILE + 2);
    r(C.woodLight, x + 1, end - 1, 1, TILE);
  }
}

/** Two shelves of bottles over the counter, with the name of the bar between them. */
function shelves(r: Rect, x0: number) {
  r(C.woodDark, x0, 8, 104, 27);
  r(C.wood, x0 + 1, 9, 102, 25);
  r(C.woodDark, x0 + 34, 9, 36, 25);
  write(r, 'CHIKI', C.amber, x0 + 41, 12);
  write(r, 'BAR', C.amber, x0 + 45, 22);
  for (const from of [x0 + 2, x0 + 72])
    for (const y of [20, 32]) {
      r(C.woodLight, from, y, 30, 1);
      for (let i = 0; i < 7; i++) {
        const color = [C.cider, C.amber, C.cider, C.white, C.red, C.cider, C.sky][(i * 3 + y + from) % 7];
        const x = from + 1 + i * 4;
        r(color, x, y - 6, 3, 6);
        r(color, x + 1, y - 9, 1, 3);
        r(C.ciderLight, x, y - 5, 1, 3);
      }
    }
}

function chalkboard(r: Rect, x: number) {
  r(C.woodLight, x, 9, 24, 26);
  r(C.board, x + 2, 11, 20, 22);
  r(C.amber, x + 6, 13, 12, 2);
  for (let i = 0; i < 4; i++) {
    r(C.chalk, x + 4, 18 + i * 4, 7 + ((i * 5) % 4), 1);
    r(C.chalk, x + 17, 18 + i * 4, 3, 1);
  }
}

/** Way to the kitchen: a swing door with its round window. */
function kitchenDoor(r: Rect, x: number) {
  r(C.woodDark, x, 12, 20, 36);
  r(C.steel, x + 2, 14, 16, 34);
  r(C.steelLight, x + 3, 14, 2, 34);
  r(C.steelDark, x + 2, 40, 16, 1);
  r(C.steelDark, x + 7, 20, 7, 7);
  r('#fff0b0', x + 8, 21, 5, 5);
}

/** Framed view: the beach, or the green hills behind the village. */
function picture(r: Rect, x: number, sea: boolean) {
  r(C.woodDark, x, 11, 26, 19);
  r(C.sky, x + 2, 13, 22, 15);
  if (sea) {
    r('#3878b0', x + 2, 19, 22, 5);
    r('#f0dc9c', x + 2, 24, 22, 4);
    r(C.white, x + 5, 23, 14, 1);
    r(C.leafDark, x + 13, 16, 7, 4);
  } else {
    r('#88a0b0', x + 6, 16, 14, 5);
    r(C.white, x + 10, 15, 5, 2);
    r(C.leaf, x + 2, 21, 22, 7);
    r(C.leafDark, x + 2, 24, 9, 4);
  }
}

function counter(r: Rect, x: number, y: number, wide: number) {
  r(C.shadow, x, y + 20, wide + 3, 5);
  r(C.woodDark, x, y + 6, wide, 15);
  for (let i = 1; i < wide - 2; i += 13) {
    r(C.wood, x + i, y + 8, 11, 11);
    r(C.woodLight, x + i, y + 8, 11, 1);
  }
  r(C.woodTop, x, y, wide, 6);
  r('#c88c5c', x, y, wide, 1);
  r(C.woodDark, x, y + 6, wide, 1);
  // Coffee machine
  r(C.steelDark, x + 4, y - 10, 24, 13);
  r(C.steel, x + 5, y - 10, 22, 8);
  r(C.steelLight, x + 5, y - 10, 22, 2);
  r(C.red, x + 8, y - 6, 3, 2);
  for (const k of [9, 18]) r(C.ink, x + k, y - 2, 5, 2);
  r(C.white, x + 11, y, 3, 3);
  // Beer tap
  r(C.steelDark, x + 48, y - 8, 3, 10);
  r(C.steelLight, x + 44, y - 9, 11, 3);
  for (const k of [45, 51]) r(C.amber, x + k, y - 12, 2, 4);
  // Glass case with the tapas
  r(C.steelDark, x + 88, y - 7, 34, 10);
  r('#c8e0e8', x + 89, y - 6, 32, 8);
  for (let i = 0; i < 4; i++) {
    r(C.white, x + 91 + i * 8, y - 1, 6, 2);
    r([C.amber, C.red, C.leaf, '#f0d070'][i], x + 92 + i * 8, y - 3, 4, 2);
  }
  // Cider, ready to be poured
  for (const k of [32, 37, 148]) {
    r(C.cider, x + k, y - 6, 4, 8);
    r(C.cider, x + k + 1, y - 10, 2, 4);
    r(C.ciderLight, x + k, y - 5, 1, 6);
  }
  r('#e8d880', x + 153, y - 2, 4, 4);
  r(C.white, x + 153, y - 4, 4, 2);
}

function stool(c: Ctx, r: Rect, x: number, y: number, who: Look | null) {
  r(C.shadow, x + 3, y + 11, 11, 3);
  for (const k of [4, 11]) r(C.steelDark, x + k, y + 5, 1, 8);
  r(C.steelDark, x + 4, y + 9, 8, 1);
  r(C.red, x + 3, y + 2, 10, 4);
  r(C.redLight, x + 3, y + 2, 10, 1);
  if (who) drawCharacter(c, x, y - 9, 'up', 0, who);
}

/** Table with a chair at each side, three tiles wide. In the dining room it has a tablecloth. */
function table(c: Ctx, r: Rect, x: number, y: number, laid: boolean) {
  const seed = ((x / TILE) * 7 + (y / TILE) * 4) % 5;
  r(C.shadow, x + 3, y + 12, 43, 4);
  for (const [k, side] of [[3, 'right'], [34, 'left']] as const) {
    const back = side === 'right' ? k : k + 9;
    r(C.woodDark, x + k, y + 5, 11, 9);
    r(C.woodLight, x + k + 1, y + 5, 9, 5);
    r(C.woodDark, x + back, y - 4, 2, 17);
    if (side === 'right' ? seed < 3 : seed % 2 === 0) drawCharacter(c, x + k - 2, y - 9, side, 0, CROWD[((x / TILE) * 5 + (y / TILE) * 3 + (k > 3 ? 4 : 0)) % CROWD.length]);
  }
  r(C.woodDark, x + 14, y + 1, 20, 13);
  r(C.woodTop, x + 14, y, 20, 8);
  if (laid) {
    r(C.white, x + 13, y - 1, 22, 9);
    r(C.shade, x + 13, y + 8, 22, 4);
    for (let i = 0; i < 22; i += 4) r(seed % 2 ? C.redLight : C.ciderLight, x + 13 + i, y + 8, 2, 4);
  }
  r(C.cider, x + 22, y - 6, 3, 8);
  r(C.cider, x + 23, y - 9, 1, 3);
  for (const k of [16, 28]) {
    r(C.steelLight, x + k, y + 3, 5, 3);
    r(C.amber, x + k + 1, y + 3, 3, 2);
  }
}

function plant(r: Rect, x: number, y: number) {
  r(C.shadow, x + 2, y + 12, 13, 3);
  r(C.pot, x + 4, y + 5, 8, 9);
  r('#e08858', x + 3, y + 4, 10, 2);
  for (const [dx, dy, w, h] of [[2, -6, 5, 9], [7, -9, 4, 12], [10, -4, 4, 8], [0, -1, 5, 4]]) {
    r(C.leafDark, x + dx, y + dy, w, h);
    r(C.leaf, x + dx, y + dy, w - 2, h - 2);
  }
}
