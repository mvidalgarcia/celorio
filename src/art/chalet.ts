/** Houses of El Bosque: semi-detached, each pair under one wide gable clad in wood, with balconies at both ends. */
import { doorOf, type Building } from '../core/map.ts';
import { hash } from '../core/route.ts';

type Ctx = CanvasRenderingContext2D;
type Rect = (color: string, x: number, y: number, w: number, h: number) => void;

const WALLS = [
  { wall: '#f8f6ee', shade: '#d4d0c4' },
  { wall: '#f4ecd8', shade: '#d0c4a8' },
];
const WOODS = [
  { wood: '#a86840', dark: '#804828', light: '#c48458' },
  { wood: '#8c5434', dark: '#683820', light: '#a86c48' },
];
const ROOFS = {
  slate: { roof: '#707884', light: '#8c94a0', dark: '#4c5460' },
  tile: { roof: '#c8603c', light: '#e07c50', dark: '#983c28' },
};
const C = {
  trim: '#fcfcf8', trimDark: '#b0aca4', frame: '#5c3824', glass: '#587090', glassLight: '#a8c8e0', rail: '#282830',
  stone: '#a89c8c', stoneDark: '#887c70', shadow: 'rgba(40,40,64,.28)', plant: '#48984c', flower: '#e06070',
};

/** Height of the front wall at its ends, and how much higher the roof is at the ridge. */
const WALL = 37;
const RISE = 19;

/** Draws one house with its top-left corner at (ox, oy): half a pair, or a whole gable if it stands alone. */
export function drawChalet(c: Ctx, b: Building, ox: number, oy: number, tile: number) {
  const width = b.rows[0].length * tile;
  const height = b.rows.length * tile;
  const r: Rect = (color, x, y, w, h) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };
  const ridge = b.half === 'left' ? width : b.half === 'right' ? 0 : width / 2;
  const reach = b.half ? width : width / 2;
  const roof = ROOFS[b.roof];
  // Both halves of a pair look alike: they share the row, not the id
  const { wall, shade } = WALLS[(b.y >> 2) % WALLS.length];
  const timber = WOODS[(b.y >> 1) % WOODS.length];
  const top = height - WALL;
  /** How far down the slope each column is, in pixels on screen. */
  const fall = (x: number) => Math.round((Math.abs(x + 1 - ridge) / reach) * RISE);

  // Front, set back under the eaves at the free ends
  const start = b.half === 'right' ? 0 : 2;
  const end = b.half === 'left' ? width : width - 2;
  r(wall, start, top - RISE, end - start, WALL + RISE);
  for (let x = start; x < end; x += 2) {
    const from = top - RISE + fall(x);
    r(x % 6 === 2 ? timber.dark : x % 6 === 4 ? timber.light : timber.wood, x, from, 2, Math.max(0, top - from + 1));
  }
  r(shade, start, top + 1, end - start, 1);
  r(C.stone, start, height - 4, end - start, 4);
  for (let x = 5; x < width - 4; x += 9) r(C.stoneDark, x, height - 4, 1, 3);
  r(C.stoneDark, start, height - 1, end - start, 1);
  if (b.half === 'right') r(shade, 0, top + 2, 1, WALL - 6); // joint between the two houses
  else r(shade, 2, top, 1, WALL);
  if (b.half !== 'left') r(shade, width - 4, top, 2, WALL);

  const door = (doorOf(b).x - b.x) * tile;
  entrance(r, door, height, timber, wall);
  r('#2c2c38', door + 15, height - 15, 2, 4);
  r('#f8ecb0', door + 15, height - 14, 1, 2);
  // Outer end: balcony. Inner end, or the other side if alone: slim windows
  const left = { from: 4, to: door - 1 };
  const right = { from: door + tile + 1, to: width - 4 };
  const [outer, inner] = b.half === 'right' ? [right, left] : [left, right];
  // Most of them are holiday homes: many have their cream blinds down
  const shut = (n: number) => hash(b.id, n) > 0.55;
  balcony(r, outer.from, outer.to, top, height, shade, shut);
  slim(r, inner.from, inner.to, top, height, shade, shut);

  // Roof, over the top of the front
  for (let x = 0; x < width; x += 2) {
    const sunny = x < ridge;
    const from = fall(x);
    const to = top - RISE + fall(x);
    r(sunny ? roof.light : roof.roof, x, from, 2, to - from);
    for (let y = from + 5; y < to - 2; y += 6) r(sunny ? roof.roof : roof.dark, x, y, 2, 1);
    if (x % 8 === 0) for (let y = from + 1, i = 0; y < to - 3; y += 6, i++) r(sunny ? roof.roof : roof.dark, x + (i % 2 ? 1 : 0), y, 1, 4);
    r(roof.dark, x, from, 2, 1);
    // White bargeboard and its shadow on the wood
    r(C.trim, x, to - 1, 2, 3);
    r(C.trimDark, x, to + 2, 2, 1);
    r(C.shadow, x, to + 3, 2, 2);
  }
  // Slates that slipped or were replaced, and lichen
  for (let k = 0; k < (width * top) / 260; k++) {
    const x = Math.floor(hash(b.id + 3, k) * (width - 8)) + 3;
    const y = fall(x) + 3 + Math.floor((hash(b.id + 5, k + 90) * (top - RISE - 12)) / 6) * 6;
    r(k % 3 === 0 ? '#9ca08c' : k % 3 === 1 ? roof.dark : roof.light, x, y, 4, k % 3 === 0 ? 1 : 3);
  }
  if (b.half !== 'right') r(roof.dark, 0, fall(0), 1, top - RISE);
  if (b.half !== 'left') r(roof.dark, width - 1, fall(width - 2), 1, top - RISE);
  r(roof.dark, Math.min(Math.max(ridge - 1, 0), width - 1), 0, b.half ? 1 : 2, top - RISE - 1);

  // Aerial on one side of the roof, or a dish
  if (hash(b.id, 31) > 0.3) {
    const x = b.half === 'right' ? 12 : width - 22;
    if (hash(b.id, 32) > 0.45) {
      r('#3c3c48', x + 5, 12, 1, 15);
      r('#a8a8b4', x, 13, 11, 1);
      for (const u of [0, 3, 7, 10]) r('#3c3c48', x + u, 12, 1, 3);
      r('#a8a8b4', x + 2, 18, 7, 1);
    } else {
      r('#3c3c48', x + 4, 22, 2, 5);
      r('#a8a8ac', x, 16, 9, 7);
      r('#ececf0', x + 1, 16, 7, 6);
      r('#3c3c48', x + 4, 18, 2, 1);
    }
  }

  // Chimney
  const chimney = b.half === 'right' ? width - 30 : 20;
  r(C.shadow, chimney + 8, 21, 5, 8);
  r(wall, chimney, 14, 9, 14);
  r(shade, chimney + 6, 14, 3, 14);
  r(roof.dark, chimney - 1, 11, 11, 4);
  r(C.rail, chimney + 2, 12, 5, 1);
}

function pane(r: Rect, x: number, y: number, w: number, h: number) {
  r(C.frame, x, y, w, h);
  r(C.glass, x + 1, y + 1, w - 2, h - 2);
  r(C.glassLight, x + 1, y + 1, Math.max(1, (w >> 1) - 1), 3);
}

function entrance(r: Rect, x: number, height: number, timber: (typeof WOODS)[number], wall: string) {
  // Window above, little roof and door, as wide as its tile
  pane(r, x + 3, height - WALL + 5, 10, 9);
  r(C.trim, x - 1, height - 21, 18, 2);
  r(C.trimDark, x - 1, height - 19, 18, 1);
  r(C.shadow, x, height - 18, 16, 2);
  r(timber.dark, x + 3, height - 17, 10, 15);
  r(timber.wood, x + 4, height - 16, 8, 14);
  r(timber.light, x + 5, height - 15, 2, 6);
  r('#f8d860', x + 10, height - 9, 1, 2);
  r(wall, x + 1, height - 2, 14, 2);
  r(C.stoneDark, x + 1, height - 1, 14, 1);
}

function blind(r: Rect, x: number, y: number, w: number, h: number) {
  r('#ece0c4', x + 1, y + 1, w - 2, h - 2);
  for (let k = 2; k < h - 1; k += 2) r('#d0c4a4', x + 1, y + k, w - 2, 1);
}

function balcony(r: Rect, from: number, to: number, top: number, height: number, shade: string, shut: (n: number) => boolean) {
  const width = to - from;
  const w = Math.min(width - 2, 26);
  const x = from + Math.floor((width - w) / 2);
  pane(r, x + 2, top + 4, Math.floor(w / 2) - 1, 13);
  pane(r, x + Math.floor(w / 2) + 2, top + 4, Math.ceil(w / 2) - 4, 13);
  if (shut(40)) blind(r, x + 2, top + 4, Math.floor(w / 2) - 1, 13);
  if (shut(41)) blind(r, x + Math.floor(w / 2) + 2, top + 4, Math.ceil(w / 2) - 4, 13);
  r(shade, from, top + 18, width, 2);
  r(C.shadow, from, top + 20, width, 2);
  r(C.rail, from, top + 11, width, 1);
  for (let i = 0; i < width; i += 2) r(C.rail, from + i, top + 12, 1, 6);
  if (width > 20) {
    r(C.plant, from + 2, top + 9, 6, 3);
    r(C.flower, from + 3, top + 9, 2, 1);
  }
  pane(r, x + 1, height - 14, w - 2, 8);
  if (shut(42)) blind(r, x + 1, height - 14, w - 2, 8);
  r(C.frame, x + Math.floor(w / 2), height - 14, 1, 8);
}

function slim(r: Rect, from: number, to: number, top: number, height: number, shade: string, shut: (n: number) => boolean) {
  const windows = to - from > 26 ? 3 : to - from > 16 ? 2 : 1;
  for (let i = 0; i < windows; i++) {
    const x = Math.round(from + ((i + 0.5) * (to - from)) / windows) - 3;
    pane(r, x, top + 4, 6, 12);
    if (shut(43 + i)) blind(r, x, top + 4, 6, 12);
    r(shade, x - 1, top + 16, 8, 1);
    pane(r, x, height - 15, 6, 9);
    if (shut(47 + i)) blind(r, x, height - 15, 6, 9);
    r(shade, x - 1, height - 6, 8, 1);
  }
}
