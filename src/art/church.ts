/** San Salvador church: stone front of 1660 with three floors at the west end, and a long whitewashed nave behind it. */
import type { Building } from '../core/map.ts';
import { write } from './lettering.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  line: '#584840', wall: '#f4f0e8', shade: '#d4ccc0', stain: '#e4dcd0', gutter: '#484448',
  stone: '#ccb490', stoneDark: '#a08464', stoneLight: '#e4d4b4', ashlar: '#dcd0bc', ashlarDark: '#a89c88',
  red: '#c48c64', redDark: '#9c6444', redLight: '#dcac80',
  roof: '#b85040', roofLight: '#d87458', roofDark: '#843430', glass: '#6c90b8', glassLight: '#b0d4ec',
  frame: '#784830', wood: '#4c3028', woodDark: '#2c1c1c', woodLight: '#7c5440', iron: '#282428',
  hollow: '#383048', bell: '#8c7c50', bellLight: '#c8b478', saint: '#fcfcfc', lamp: '#f8e8a8',
  panel: '#f8f8f4', blue: '#2858a8', yellow: '#f8d038', shadow: 'rgba(40,32,48,.25)',
};

/** Draws the whole building with its top-left corner at (ox, oy). */
export function drawChurch(c: Ctx, b: Building, ox: number, oy: number, tile: number) {
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };
  /** Round-arched opening. */
  const arch = (color: string, x: number, y: number, w: number, h: number) => {
    const radius = w / 2;
    for (let i = 0; i < radius; i++) {
      const half = Math.round(Math.sqrt(radius ** 2 - (radius - i - 0.5) ** 2));
      r(color, x + radius - half, y + i, half * 2, 1);
    }
    r(color, x, y + radius, w, h - radius);
  };

  const width = b.rows[0].length * tile;
  const height = b.rows.length * tile;
  // The front block is whatever sticks out to the south; if nothing does, six tiles.
  const step = b.rows.at(-1)!.trimEnd().length;
  const towerTiles = step >= 4 && step <= 9 ? step : Math.min(6, Math.floor(b.rows[0].length / 2));
  const tower = towerTiles * tile;

  // ---- Nave ----
  const east = b.rows.findLastIndex((row) => row.trimEnd().length > towerTiles + 2);
  const bottom = (east + 1) * tile;
  const eaves = bottom - 3 * tile;
  const ridge = Math.round(eaves * 0.45);
  r(C.roofLight, tower, 0, width - tower, ridge);
  r(C.roof, tower, ridge, width - tower, eaves - ridge);
  for (let y = 7; y < eaves; y += 8)
    for (let x = tower + ((y >> 3) % 2) * 4; x < width; x += 8) r(y < ridge ? C.roof : C.roofDark, x, y, 5, 1);
  r(C.roofDark, tower, ridge - 1, width - tower, 3);
  r(C.roofLight, tower, ridge - 2, width - tower, 1);
  r(C.roofDark, tower, eaves - 3, width - tower, 3);
  r(C.roofDark, width - 2, 0, 2, eaves);
  // The roof edge follows the real outline on the north side.
  for (let x = towerTiles; x < b.rows[0].length; x++) {
    const top = b.rows.findIndex((row) => row[x] === '#');
    if (top >= 0) r(C.roofDark, x * tile, top * tile, tile, 2);
  }

  r(C.wall, tower, eaves, width - tower, bottom - eaves);
  r(C.shade, tower, eaves, width - tower, 4);
  // Old whitewash, with small windows on two levels
  for (let x = tower + 5, i = 0; x < width - 6; x += 11, i++) r(C.stain, x, eaves + 7 + ((i * 17) % 32), 5, 2);
  r(C.stoneDark, tower, bottom - 4, width - tower, 4);
  for (let x = tower + tile, i = 0; x + 10 <= width; x += 2 * tile, i++) {
    const [y, h] = i % 2 ? [eaves + 9, 10] : [eaves + 19, 15];
    r(C.ashlarDark, x - 2, y - 2, 11, h + 4);
    r(C.ashlar, x - 2, y - 2, 10, h + 3);
    r(C.hollow, x, y, 6, h);
    r(C.glass, x + 1, y + 1, 4, h - 2);
    r(C.glassLight, x + 1, y + 1, 1, h - 4);
  }

  // ---- Front block ----
  const mid = tower / 2;
  const cap = height - 134; // eaves
  const upper = cap + 42; // moulding under the top floor
  const middle = upper + 40; // moulding over the ground floor

  // Roof: hipped towards the west, and running into the nave's on the east
  const top = 20;
  for (let y = top; y < cap; y++) {
    const slope = Math.round((1 - (y - top) / (cap - top)) * 22);
    r(C.roof, slope, y, tower - slope, 1);
    r(C.roofLight, slope, y, 4, 1);
    if ((y - top) % 6 === 4) for (let x = slope + 6 + (y % 4); x < tower - 5; x += 8) r(C.roofDark, x, y, 5, 1);
  }
  r(C.roofDark, 22, top, tower - 22, 2);
  r(C.roofDark, tower - 2, top, 2, cap - top);

  // Masonry: reddish on the top floor, paler below
  const masonry = (from: number, to: number, body: string, dark: string, light: string) => {
    r(body, 0, from, tower, to - from);
    for (let y = from + 4, row = 0; y < to; y += 5, row++)
      for (let x = -((row * 7) % 12), i = row; x < tower; i++) {
        const w = 9 + ((i * 7) % 6);
        const [a, z] = [Math.max(0, x), Math.min(tower, x + w)];
        if (i % 3 === 0) r(light, a, y - 4, z - a, 4);
        r(dark, a, y, Math.max(0, z - a - 2), 1);
        if (i % 2) r(dark, a, y - 3, 1, 2);
        x += w;
      }
  };
  masonry(cap, upper, C.red, C.redDark, C.redLight);
  masonry(upper, height, C.stone, C.stoneDark, C.stoneLight);
  // Dressed stone at the corners
  for (let y = upper + 4, i = 0; y < height; y += 8, i++)
    for (const x of [0, tower - (i % 2 ? 6 : 9)]) {
      r(C.ashlar, x, y, i % 2 ? 6 : 9, 7);
      r(C.ashlarDark, x, y + 7, i % 2 ? 6 : 9, 1);
    }

  // Eaves with their brick corbels
  r(C.gutter, 0, cap, tower, 3);
  for (let x = 0; x < tower; x += 4) r(C.roofDark, x, cap + 3, 2, 2);
  r(C.shadow, 0, cap + 3, tower, 4);
  for (const y of [upper, middle]) {
    r(C.ashlar, 0, y, tower, 3);
    r(C.ashlarDark, 0, y + 3, tower, 1);
  }

  // Bell gable over the front, topped by a stone cross
  const gable = cap - 31;
  r(C.shadow, mid + 14, gable + 6, 4, 25);
  r(C.line, mid - 15, gable, 29, 31);
  r(C.ashlar, mid - 14, gable + 3, 27, 28);
  r(C.ashlar, mid - 14, gable + 1, 4, 2);
  r(C.ashlar, mid + 9, gable + 1, 4, 2);
  r(C.ashlarDark, mid + 10, gable + 3, 3, 28);
  for (let y = gable + 7, i = 0; y < cap; y += 5, i++) {
    r(C.ashlarDark, mid - 14, y, 5 + (i % 2) * 2, 1);
    r(C.ashlarDark, mid + 7, y, 4, 1);
  }
  arch(C.ashlarDark, mid - 7, gable + 5, 14, 20);
  arch(C.hollow, mid - 6, gable + 6, 12, 19);
  arch(C.bell, mid - 3, gable + 10, 6, 9);
  r(C.bell, mid - 4, gable + 18, 8, 2);
  r(C.bellLight, mid - 2, gable + 12, 1, 6);
  r(C.line, mid - 5, gable - 10, 10, 9);
  r(C.line, mid - 2, gable - 11, 4, 14);
  r(C.ashlar, mid - 1, gable - 10, 2, 12);
  r(C.ashlar, mid - 4, gable - 7, 8, 2);
  r(C.ashlar, mid - 4, gable - 8, 1, 4);
  r(C.ashlar, mid + 3, gable - 8, 1, 4);
  r(C.ashlar, mid - 2, gable - 10, 4, 1);

  const sash = (x: number, y: number, w: number, h: number, frame: string) => {
    r(frame, x, y, w, h);
    r(C.glass, x + 2, y + 2, w - 4, h - 4);
    r(C.glassLight, x + 2, y + 2, 2, h - 6);
    r(frame, x + w / 2 - 1, y, 2, h);
  };
  // Top floor
  for (const x of [mid - 34, mid, mid + 34]) sash(x - 8, cap + 14, 16, 17, C.frame);

  // Middle floor: two windows, and a balcony with a saint in a niche above it
  for (const x of [mid - 34, mid + 34]) {
    r(C.ashlarDark, x - 11, upper + 6, 23, 22);
    r(C.ashlar, x - 11, upper + 6, 22, 21);
    sash(x - 7, upper + 9, 14, 15, C.woodDark);
    r(C.woodDark, x - 5, upper + 16, 10, 1);
  }
  r(C.ashlar, mid - 56, upper + 28, 40, 11);
  // As carved: all in one go, and with a small raised nought
  write(r, 'ANNO', C.redDark, mid - 54, upper + 30);
  write(r, '166', C.redDark, mid - 33, upper + 30);
  write(r, 'o', C.redDark, mid - 20, upper + 29);
  r(C.ashlar, mid - 12, upper + 4, 24, 36);
  r(C.ashlarDark, mid + 12, upper + 4, 1, 36);
  arch(C.stoneDark, mid - 5, upper + 5, 10, 11);
  r(C.saint, mid - 1, upper + 8, 3, 2);
  r(C.saint, mid - 2, upper + 10, 5, 6);
  r(C.shade, mid + 2, upper + 11, 1, 5);
  r(C.woodDark, mid - 7, upper + 18, 14, 22);
  r(C.glass, mid - 5, upper + 20, 4, 17);
  r(C.glass, mid + 1, upper + 20, 4, 17);
  r(C.glassLight, mid - 5, upper + 20, 1, 12);
  for (let x = mid - 15; x <= mid + 14; x += 3) r(C.iron, x, upper + 28, 1, 12);
  r(C.iron, mid - 16, upper + 27, 32, 2);
  r(C.ashlar, mid - 17, middle, 34, 4);
  r(C.ashlarDark, mid - 15, middle + 4, 30, 2);

  // Ground floor: carved double door between dressed jambs
  r(C.ashlar, mid - 21, middle + 6, 42, height - middle - 6);
  r(C.ashlarDark, mid + 20, middle + 6, 1, height - middle - 6);
  for (let y = middle + 14; y < height; y += 9) {
    r(C.ashlarDark, mid - 21, y, 6, 1);
    r(C.ashlarDark, mid + 15, y, 6, 1);
  }
  const door = middle + 11;
  r(C.woodDark, mid - 15, door, 30, height - door);
  for (const x of [mid - 13, mid + 1])
    for (let y = door + 2; y + 11 <= height; y += 13) {
      r(C.wood, x, y, 12, 12);
      for (let i = 0; i < 5; i++) {
        r(C.woodLight, x + 5 - i, y + 1 + i, 2, 1);
        r(C.woodLight, x + 5 + i, y + 1 + i, 2, 1);
        r(C.woodLight, x + 1 + i, y + 6 + i, 2, 1);
        r(C.woodLight, x + 9 - i, y + 6 + i, 2, 1);
      }
    }
  r(C.stoneDark, 0, height - 2, mid - 21, 2);
  r(C.stoneDark, mid + 21, height - 2, mid - 21, 2);

  // Wrought-iron lanterns
  for (const x of [mid - 32, mid + 26]) {
    r(C.iron, x + 1, middle + 4, 4, 2);
    r(C.iron, x, middle + 6, 6, 1);
    r(C.lamp, x + 1, middle + 7, 4, 7);
    r(C.iron, x, middle + 7, 1, 6);
    r(C.iron, x + 5, middle + 7, 1, 6);
    r(C.iron, x + 1, middle + 14, 4, 1);
    r(C.iron, x + 2, middle + 15, 2, 5);
    r(C.iron, x - 1, middle + 19, 7, 1);
  }

  // Sign of the Way of St James, and the parish noticeboard
  r(C.line, mid - 42, height - 16, 2, 16);
  r(C.panel, mid - 49, height - 25, 16, 9);
  r(C.blue, mid - 48, height - 24, 4, 3);
  r(C.yellow, mid - 47, height - 23, 2, 1);
  r(C.ashlarDark, mid - 42, height - 23, 7, 1);
  r(C.ashlarDark, mid - 47, height - 19, 12, 1);
  r(C.frame, mid + 34, height - 27, 13, 2);
  r(C.wood, mid + 35, height - 25, 11, 12);
  r(C.panel, mid + 37, height - 23, 7, 8);
}
