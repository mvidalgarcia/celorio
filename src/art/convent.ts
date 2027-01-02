/** San Salvador convent: its long south front, in three stretches, and the stone bell tower over the cloister. */
import type { Building } from '../core/map.ts';

type Ctx = CanvasRenderingContext2D;
type Rect = (color: string, x: number, y: number, w: number, h: number) => void;

const C = {
  ochre: '#f4d49c', ochreDark: '#d8b078', white: '#f8f4e8', stone: '#c49c84', stoneDark: '#9c7460', plinth: '#c8a890',
  line: '#302830', glass: '#586c88', glassLight: '#a0bcd4', rail: '#282428', hollow: '#383040',
  roof: '#c06040', roofLight: '#d88458', roofDark: '#8c4030', step: '#d0ccc4', stepDark: '#98928c',
  tower: '#c4b498', towerLight: '#dcd0b4', towerDark: '#94846c', bell: '#8c8c50', bellLight: '#c0c078',
  shadow: 'rgba(40,32,48,.28)',
};

/** Tiles the front takes up at the bottom of each column. */
export const CONVENT_FRONT = 3;
/** The tower, in tiles from the corner of the building: it stands beside the cloister. */
const TOWER = { x: 21, y: 1, wide: 5, high: 8 };
/** Width of the entrance, which closes the middle stretch on the right, and of a bay of the modern wing. */
const ENTRANCE = 7;

/** Consecutive columns whose front is on the same row. */
type Stretch = { from: number; to: number; bottom: number };

function stretches(b: Building): Stretch[] {
  const found: Stretch[] = [];
  for (let x = 0; x < Math.max(...b.rows.map((r) => r.length)); x++) {
    const bottom = b.rows.findLastIndex((r) => r[x] === '#');
    const last = found.at(-1);
    if (last?.bottom === bottom) last.to = x;
    else found.push({ from: x, to: x, bottom });
  }
  return found;
}

/** Draws what can be seen of it from one of its cells, with the building's corner at (ox, oy), over the plain roof. */
export function drawConvent(c: Ctx, b: Building, ox: number, oy: number, tile: number, col: number, row: number) {
  const at = (dx: number, dy: number): Rect => (color, x, y, w, h) => {
    c.fillStyle = color;
    c.fillRect(ox + dx + x, oy + dy + y, w, h);
  };
  const all = stretches(b);
  const index = all.findIndex((s) => col >= s.from && col <= s.to);
  const { from, to, bottom } = all[index];
  if (row > bottom - CONVENT_FRONT) {
    const r = at(from * tile, (bottom - CONVENT_FRONT + 1) * tile);
    const width = (to - from + 1) * tile;
    if (index === 0) old(r, 0, width);
    else if (index === 1) {
      const door = width - ENTRANCE * tile;
      old(r, 0, door);
      entrance(r, door);
    } else modern(r, width);
    // Eaves, and the edge where the next stretch stands further back
    r(C.roofDark, 0, 0, width, 2);
    r(C.shadow, 0, 2, width, 2);
    r(C.ochreDark, width - 2, 2, 2, 46);
    return;
  }
  if (index > 0 && row > bottom - CONVENT_FRONT - 2 && to - from >= 4) {
    const width = (to - from + 1) * tile;
    const many = Math.floor(width / 72);
    for (let i = 0; i < many; i++)
      dormer(at(from * tile, (bottom - CONVENT_FRONT - 1) * tile), Math.round(((i + 0.5) * width) / many) - 8);
  }
  if (col >= TOWER.x && col <= TOWER.x + TOWER.wide && row >= TOWER.y && row < TOWER.y + TOWER.high)
    tower(at(TOWER.x * tile, TOWER.y * tile), TOWER.wide * tile, TOWER.high * tile);
}

/** Window with its stone surround, 16 pixels wide. */
function window(r: Rect, x: number, y: number, high: number, rail = false) {
  r(C.stone, x, y, 16, high);
  r(C.stoneDark, x, y + high - 1, 16, 1);
  r(C.line, x + 3, y + 3, 10, high - 5);
  r(C.glass, x + 4, y + 4, 3, high - 7);
  r(C.glass, x + 9, y + 4, 3, high - 7);
  r(C.glassLight, x + 4, y + 4, 3, 2);
  r(C.glassLight, x + 9, y + 4, 3, 2);
  if (!rail) return;
  r(C.rail, x + 3, y + high - 8, 10, 1);
  for (let i = 0; i < 5; i++) r(C.rail, x + 3 + i * 2, y + high - 7, 1, 5);
}

/** Small dark dormer on the south slope, 16 pixels wide, with its own little gable. */
function dormer(r: Rect, x: number) {
  r(C.shadow, x + 15, 14, 4, 10);
  for (let i = 0; i < 7; i++) {
    r(C.roofLight, x + 7 - i, 5 + i, 2 + i * 2, 1);
    r(C.roofDark, x + 7 - i, 6 + i, 2 + i * 2, 1);
  }
  r(C.ochreDark, x + 2, 12, 12, 12);
  r(C.line, x + 4, 13, 8, 10);
  r(C.glass, x + 5, 14, 6, 8);
  r(C.glassLight, x + 5, 14, 2, 4);
  r(C.roofDark, x + 2, 24, 12, 1);
}

function wall(r: Rect, x: number, width: number) {
  r(C.ochre, x, 0, width, 48);
  r(C.plinth, x, 44, width, 4);
  r(C.stoneDark, x, 47, width, 1);
}

/** Two floors, with the windows in pairs over a whitewashed stretch. */
function old(r: Rect, x: number, width: number) {
  wall(r, x, width);
  const pairs = Math.max(1, Math.floor((width + 16) / 80));
  const gap = (width - pairs * 48) / (pairs + 1);
  for (let i = 0; i < pairs; i++) {
    const px = Math.round(x + gap + i * (48 + gap));
    r(C.white, px + 4, 2, 40, 42);
    for (const w of [px, px + 32]) {
      window(r, w, 6, 20, true);
      window(r, w, 29, 14);
    }
  }
}

/** Porch with its own little roof, up a flight of stone steps. */
function entrance(r: Rect, x: number) {
  wall(r, x, 112);
  r(C.white, x + 4, 2, 24, 42);
  window(r, x + 8, 5, 15);
  window(r, x + 8, 24, 15);
  // Wide window above the porch
  r(C.stone, x + 44, 4, 46, 11);
  r(C.line, x + 47, 6, 40, 7);
  for (let i = 0; i < 4; i++) r(C.glass, x + 48 + i * 10, 7, 8, 5);
  r(C.roofLight, x + 36, 17, 62, 2);
  r(C.roof, x + 35, 19, 64, 3);
  r(C.roofDark, x + 35, 22, 64, 1);
  for (let i = 0; i < 16; i++) r(C.roofDark, x + 37 + i * 4, 18, 1, 4);
  r(C.hollow, x + 39, 23, 56, 13);
  r(C.glass, x + 52, 25, 30, 11);
  for (const i of [0, 10, 20, 29]) r(C.line, x + 52 + i, 25, 1, 11);
  for (const p of [39, 91]) r(C.white, x + p, 23, 4, 13);
  // Steps, between two low walls
  for (let i = 0; i < 4; i++) {
    r(C.step, x + 46 - i * 2, 36 + i * 3, 42 + i * 4, 2);
    r(C.stepDark, x + 46 - i * 2, 38 + i * 3, 42 + i * 4, 1);
  }
  for (const [p, w] of [[34, 6], [94, 6]]) {
    r(C.stone, x + p, 34, w, 14);
    r(C.plinth, x + p, 34, w, 2);
  }
}

/** The newest wing: three floors between thin pilasters. */
function modern(r: Rect, width: number) {
  wall(r, 0, width);
  const bays = Math.max(1, Math.round(width / 24));
  for (let i = 0; i < bays; i++) {
    const x = Math.round((i * width) / bays);
    const next = Math.round(((i + 1) * width) / bays);
    const middle = Math.round((x + next) / 2);
    for (const y of [5, 18]) {
      r(C.stone, middle - 5, y, 10, 11);
      r(C.line, middle - 4, y + 1, 8, 9);
      r(C.glass, middle - 3, y + 2, 6, 7);
      r(C.glassLight, middle - 3, y + 2, 2, 5);
    }
    // Ground floor, all glass
    r(C.hollow, x + 3, 32, next - x - 3, 12);
    r(C.glass, x + 5, 34, next - x - 7, 9);
    r(C.glassLight, x + 5, 34, 3, 6);
    r(C.line, middle, 33, 1, 11);
    r(C.white, x, 2, 2, 46);
    r(C.ochreDark, x + 2, 2, 1, 46);
  }
}

/** Stone tower: a low tiled roof and two arches with their bells. */
function tower(r: Rect, width: number, height: number) {
  r(C.shadow, width, 30, 10, height - 30);
  for (let i = 0; i < 18; i++) {
    const inset = Math.round(((17 - i) * (width / 2 - 8)) / 17);
    r(i % 4 === 3 ? C.roofDark : C.roof, inset, i, width - inset * 2, 1);
    r(C.roofLight, inset, i, Math.round((width / 2 - inset) * 0.8), i % 4 === 3 ? 0 : 1);
  }
  r(C.roofDark, 0, 18, width, 2);
  r(C.tower, 3, 20, width - 6, height - 20);
  r(C.shadow, 3, 20, width - 6, 3);
  // Blocks, in rows
  for (let y = 24, i = 0; y < height - 4; y += 7, i++) {
    r(C.towerDark, 3, y + 6, width - 6, 1);
    for (let x = 8 + (i % 2) * 8; x < width - 8; x += 16) {
      r(C.towerDark, x, y, 1, 6);
      if ((x + i * 3) % 5 < 2) r(C.towerLight, x + 2, y + 1, 11, 4);
    }
  }
  for (const x of [3, width - 8]) for (let y = 24, i = 0; y < height - 4; y += 7, i++) r(C.towerLight, x + (i % 2 && x > 3 ? -2 : 0), y, 5 + (i % 2) * 2, 6);
  r(C.towerDark, 2, 55, width - 4, 2);
  r(C.towerLight, 2, 54, width - 4, 1);
  for (const x of [17, width - 31]) {
    r(C.towerLight, x - 2, 30, 18, 24);
    r(C.towerDark, x, 32, 14, 22);
    r(C.towerLight, x, 32, 3, 2);
    r(C.towerLight, x + 11, 32, 3, 2);
    r(C.hollow, x + 1, 34, 12, 20);
    r(C.hollow, x + 3, 32, 8, 2);
    // Bell
    r(C.rail, x + 2, 36, 10, 2);
    r(C.bell, x + 5, 38, 4, 3);
    r(C.bell, x + 4, 41, 6, 5);
    r(C.bell, x + 3, 46, 8, 2);
    r(C.bellLight, x + 5, 40, 1, 6);
    r(C.rail, x + 6, 48, 2, 2);
  }
  r(C.hollow, width / 2 - 2, 72, 4, 12);
  r(C.towerDark, 3, height - 2, width - 6, 2);
}
