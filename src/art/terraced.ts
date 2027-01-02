/** Rows of terraced houses: each one with its own colour, step in the roof, chimney and balcony. */
import { doorOf, type Building } from '../core/map.ts';
import { hash } from '../core/route.ts';

type Ctx = CanvasRenderingContext2D;

const WALLS = [
  { wall: '#f4e4c8', shade: '#d4c0a0' },
  { wall: '#f0cfb4', shade: '#d0a88c' },
  { wall: '#f8f4ea', shade: '#d4d0c4' },
  { wall: '#f0dc9c', shade: '#ccb878' },
  { wall: '#e0b098', shade: '#bc8c74' },
];
const ROOFS = [
  { tile: '#d8704c', light: '#f09068', dark: '#a84c34' },
  { tile: '#c8603c', light: '#e07c50', dark: '#983c28' },
  { tile: '#dc8058', light: '#f4a078', dark: '#b05c3c' },
];
const C = {
  frame: '#f8f8f4', wood: '#6c4430', glass: '#587090', glassLight: '#a8c8e0', shutter: '#e0dcd0', rail: '#484450', stone: '#a89c8c', stoneDark: '#887c70',
  shadow: 'rgba(40,40,64,.28)', chimney: '#ecdcc8', leaf: '#48984c', flower: '#e06070', awnings: ['#4878a8', '#c85848', '#589060'], doors: ['#885030', '#486890', '#587848', '#a04038'],
};
const FRONT = 42;

type Paint = { wall: string; shade: string };
type Look = {
  /** Upstairs, one after another along the row. */
  upper: Paint[];
  lower: Paint;
  blind: string;
  /** Leaves of the shutters, open at the sides of the windows. */
  leaves?: string;
  chimney: 'stone' | Paint;
  /** Bays faced with stone, from the ground to the eaves. */
  bays?: boolean;
  /** Painted eaves under the tiles. */
  eaves?: string;
  /** A wall of the street that hides the ground floor, open at each door. */
  wall?: boolean;
  /** A base of stone along the ground. */
  plinth?: boolean;
  /** A painted strip between the two floors. */
  band?: string;
  /** Wooden windows behind iron bars. */
  grilles?: boolean;
};
const WHITE = { wall: '#f8f4ea', shade: '#d4d0c4' };
const RED = { wall: '#c05438', shade: '#984030' };
const ORANGE = { wall: '#e08c4c', shade: '#b86c38' };
const OCHRE = { wall: '#ecc888', shade: '#c8a468' };
const BLUE = { wall: '#88acd0', shade: '#6888b0' };
const LLAGU: Look = { upper: [WHITE, RED], lower: RED, blind: '#6c2c30', leaves: '#6c2c30', chimney: 'stone' };
const LLAGU_EAST: Look = { upper: [OCHRE, WHITE], lower: OCHRE, blind: '#e0dcd0', chimney: 'stone' };
const MAROON = { wall: '#8c2c38', shade: '#6c1c28' };
const PINK = { wall: '#d88478', shade: '#b4645c' };
const CREAM = { wall: '#f0d894', shade: '#ccb470' };
const SALMON = { wall: '#d8744c', shade: '#b05838' };
const PALE_GREEN = { wall: '#d4d8a4', shade: '#b0b480' };
/** The rows whose real front is known, by their id in OpenStreetMap. The rest get colours of the village. */
const LOOKS: Record<number, Look> = {
  // Urbanización Llagu de Mesto
  563480080: LLAGU, 563480081: LLAGU, 563480082: LLAGU, 563480083: LLAGU, 563483788: LLAGU,
  563480087: LLAGU_EAST, 563480088: LLAGU_EAST, 563480089: LLAGU_EAST, 563480090: LLAGU_EAST,
  // Beside the Villamar
  563483787: { upper: [WHITE], lower: ORANGE, blind: '#2c5844', chimney: ORANGE },
  // Los Castros: only what shows above the wall of the street, so the ground floor goes like upstairs
  563480086: { upper: [MAROON], lower: MAROON, blind: '#e0dcd0', chimney: WHITE, eaves: WHITE.wall, wall: true },
  // Number 105: pink, white surrounds, barred windows and a base of stone
  563457282: { upper: [PINK], lower: PINK, blind: '#e0dcd0', chimney: PINK, plinth: true, grilles: true },
  // Apartamentos La Encina
  563457280: { upper: [CREAM], lower: PALE_GREEN, blind: '#e0dcd0', chimney: CREAM, band: '#a85040' },
  // The cider house Castru Gaiteru
  563593611: { upper: [CREAM, SALMON, CREAM], lower: SALMON, blind: '#6c4430', chimney: CREAM, eaves: '#48589c' },
  // The blue block of flats
  563460986: { upper: [BLUE], lower: BLUE, blind: '#f0f0ec', chimney: BLUE, bays: true },
};

/** Stones of several browns, in courses of 4 pixels. */
function masonry(r: (color: string, x: number, y: number, wide: number, high: number) => void, seed: number, x: number, y: number, wide: number, high: number) {
  r('#705c4c', x, y, wide, high);
  for (let v = 0; v < high; v += 4)
    for (let u = v % 8 ? -3 : 0; u < wide; u += 6) {
      const from = Math.max(0, u);
      r(['#a08468', '#8c7058', '#b49878'][Math.floor(hash(seed + u, v) * 3)], x + from, y + v, Math.min(wide, u + 5) - from, Math.min(3, high - v));
    }
}

/** How many houses fit in a row that wide, in tiles: always an odd number, so there is a door in the middle. */
const housesIn = (wide: number) => Math.max(1, 2 * Math.round((wide / 3.4 - 1) / 2) + 1);

export function drawTerraced(c: Ctx, b: Building, ox: number, oy: number, tile: number) {
  const [width, height] = [b.rows[0].length * tile, b.rows.length * tile];
  const count = housesIn(b.rows[0].length);
  const middle = (doorOf(b).x - b.x + 0.5) * tile - width / 2;
  const look: Look | undefined = LOOKS[b.id];
  const roof = ROOFS[b.id % ROOFS.length];
  const base = Math.floor(hash(b.id, 3) * WALLS.length);
  const edge = (i: number) => Math.round((width * i) / count);
  for (let i = 0; i < count; i++) {
    const [x0, x1] = [edge(i), edge(i + 1)];
    const w = x1 - x0;
    const r = (color: string, x: number, y: number, wide: number, high: number) => {
      c.fillStyle = color;
      c.fillRect(ox + x0 + x, oy + y, wide, high);
    };
    const pick = (n: number, k: number) => Math.floor(hash(b.id + i, k) * n);
    const { wall, shade } = look ? look.upper[i % look.upper.length] : WALLS[(base + i * 2) % WALLS.length];
    const step = i % 2 ? 4 : 0;
    const top = height - FRONT;

    // Roof: the far slope, the ridge and the near one
    const ridge = Math.round(top * 0.36);
    for (let y = step; y < top; y++) {
      const near = y >= ridge + step;
      r(near ? roof.tile : roof.dark, 0, y, w, 1);
      if (y % 5 === 4) r(near ? roof.dark : roof.tile, 0, y, w, 1);
      else for (let x = y % 10 < 5 ? 1 : 4; x < w; x += 6) r(near ? roof.light : roof.tile, x, y, 2, 1);
    }
    r(roof.light, 0, ridge + step, w, 2);
    r(roof.dark, 0, step, w, 1);
    // Tiles with moss, lichen, or newer than the rest
    for (let k = 0; k < (w * top) / 130; k++) {
      const u = 4 + Math.floor(hash(b.id * 17 + i, k + 300) * (w - 10));
      const v = step + 1 + Math.floor((hash(b.id * 19 + i, k + 600) * (top - step - 6)) / 5) * 5;
      r(k % 4 === 0 ? '#8c9454' : k % 4 === 1 ? '#dcb878' : k % 2 ? roof.dark : roof.light, u, v, 3, k % 4 === 0 ? 1 : 2);
    }
    // Party wall, a bit above the tiles
    r(C.chimney, 0, step, 3, top - step);
    r(shade, 3, step, 1, top - step);
    if (i === count - 1) r(C.chimney, w - 3, step, 3, top - step);
    const chimney = 8 + pick(Math.max(1, w - 28), 1);
    if (top > 30) {
      r(C.shadow, chimney + 9, ridge + step + 1, 4, 10);
      if (look?.chimney === 'stone') masonry(r, b.id + i, chimney, ridge + step - 8, 9, 15);
      else {
        r(look?.chimney.wall ?? C.chimney, chimney, ridge + step - 8, 9, 15);
        r(look?.chimney.shade ?? shade, chimney + 6, ridge + step - 8, 3, 15);
      }
      r(roof.dark, chimney - 1, ridge + step - 10, 11, 3);
    }
    if (top > 50 && pick(2, 2)) {
      const x = Math.min(w - 14, chimney + 15);
      if (x > 4) {
        r(C.frame, x, ridge + step + 10, 9, 10);
        r(C.glass, x + 1, ridge + step + 11, 7, 8);
        r(C.glassLight, x + 1, ridge + step + 11, 3, 3);
      }
    }

    // Aerial or dish in some of them
    if (top > 30 && pick(3, 12) > 0) {
      const x = chimney > w / 2 ? 8 : w - 16;
      const y = ridge + step - 9;
      if (pick(2, 13)) {
        r('#50505c', x + 5, y, 1, 11);
        r('#9c9ca8', x, y + 1, 11, 1);
        for (const u of [0, 3, 7, 10]) r('#50505c', x + u, y, 1, 3);
      } else {
        r('#50505c', x + 4, y + 7, 2, 5);
        r('#a8a8ac', x, y + 2, 8, 6);
        r('#ececf0', x + 1, y + 2, 6, 5);
        r('#50505c', x + 4, y + 4, 2, 1);
      }
    }

    // Front
    r(wall, 0, top, w, FRONT);
    r(look?.eaves ?? roof.dark, 0, top, w, 2);
    r(C.shadow, 0, top + 2, w, 3);
    r(shade, w - 2, top + 2, 2, FRONT - 2);
    if (look) {
      r(look.lower.wall, 0, top + 20, w, FRONT - 20);
      r(look.lower.shade, w - 2, top + 20, 2, FRONT - 20);
      r(look.lower.shade, 0, top + 20, w, 1);
      if (look.band) r(look.band, 0, top + 19, w, 3);
      if (look.bays) for (const x of [2, w - 9]) masonry(r, b.id + i, x, top + 5, 7, FRONT - 9);
    }
    r(C.stone, 0, height - 4, w, 4);
    r(C.stoneDark, 0, height - 1, w, 1);
    if (look?.plinth) masonry(r, b.id + i, 0, height - 8, w, 8);
    const pane = (x: number, y: number, wide: number, high: number, closed = false) => {
      r(C.frame, x - 1, y - 1, wide + 2, high + 2);
      r(C.glass, x, y, wide, high);
      r(C.glassLight, x, y, Math.ceil(wide / 3), 3);
      r(C.frame, x + Math.floor(wide / 2), y, 1, high);
      if (closed) for (let k = 0; k < high - 4; k += 2) r(look?.blind ?? C.shutter, x, y + k, wide, 1);
      if (look?.grilles) {
        r(C.wood, x + Math.floor(wide / 2), y, 1, high);
        r(C.wood, x, y + high - 1, wide, 1);
        r(C.wood, x, y + Math.floor(high / 2), wide, 1);
        for (let u = 2; u < wide - 1; u += 3) r(C.rail, x + u, y, 1, high);
      }
      if (look?.leaves && high > 9) for (const u of [x - 4, x + wide + 1]) r(look.leaves, u, y - 1, 3, high + 2);
    };
    // Pipe of the gutter, between each two houses, and damp above the ground
    r('#8c6c58', 0, top + 2, 2, FRONT - 6);
    r('#b89880', 0, top + 2, 1, FRONT - 6);
    for (let k = 0; k < 4; k++) r('rgba(88,112,72,.18)', 4 + Math.floor(hash(b.id + i, k + 50) * (w - 12)), height - 6, 5, 2);
    // Door, on its tile in the middle house
    const door = Math.round(w / 2 + middle) - 5;
    const color = C.doors[pick(C.doors.length, 4)];
    r(C.frame, door - 1, height - 19, 12, 17);
    r(color, door, height - 18, 10, 16);
    r(C.shadow, door + 7, height - 18, 3, 16);
    r('#f8d860', door + 7, height - 10, 1, 2);
    r('#3858a0', door - 4, height - 15, 2, 2);
    r('#2c2c38', door + 12, height - 17, 2, 4);
    r('#f8ecb0', door + 12, height - 16, 1, 2);
    r(roof.tile, door - 3, height - 22, 16, 2);
    r(roof.dark, door - 3, height - 20, 16, 1);
    // Windows at its sides
    const room = Math.min(door, w - door - 10) - 6;
    if (room >= 6) {
      const wide = Math.min(room, 14);
      pane(Math.round((door - wide) / 2), height - 16, wide, 9, pick(4, 5) === 0);
      pane(Math.round((door + 10 + w - wide) / 2), height - 16, wide, 9, pick(4, 6) === 0);
      const pot = Math.round((door - wide) / 2);
      if (!look?.grilles) {
        r(C.leaf, pot, height - 7, wide, 2);
        for (let x = 1; x < wide; x += 4) r(C.flower, pot + x, height - 8, 2, 2);
      }
    }
    // Upstairs: a balcony, or two windows
    if ((i + base) % 2 === 0 && !look?.grilles) {
      const wide = Math.min(w - 12, 34);
      const x = Math.round((w - wide) / 2);
      pane(x + 3, top + 6, wide - 6, 12);
      if (pick(3, 7) === 0) {
        r(C.awnings[pick(3, 8)], x, top + 4, wide, 4);
        for (let k = 2; k < wide; k += 6) r(C.frame, x + k, top + 4, 2, 4);
      }
      r(C.rail, x, top + 12, wide, 1);
      for (let k = 0; k < wide; k += 2) r(C.rail, x + k, top + 13, 1, 5);
      r(shade, x - 1, top + 18, wide + 2, 2);
    } else {
      const wide = Math.min(11, Math.floor((w - 18) / 2));
      for (const x of [Math.round(w / 4 - wide / 2) + 1, Math.round((w * 3) / 4 - wide / 2) - 1]) pane(x, top + 6, wide, 10, pick(5, 9 + x) === 0);
    }
    if (look?.wall) {
      for (const [x, wide] of [[0, door - 2], [door + 12, w - door - 12]]) {
        r('#b8b0a4', x, height - 17, wide, 17);
        r('#e4e0d4', x, height - 19, wide, 3);
        r(C.stoneDark, x, height - 2, wide, 2);
        for (let k = 3; k < wide - 2; k += 7) r('#a09488', x + k, height - 11 + (k % 3) * 2, 4, 2);
      }
    }
  }
}
