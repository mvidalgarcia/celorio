/** Sewage pumping station: pale stone front with brick corners and a red door under a slate canopy. */
import type { Building } from '../core/map.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  line: '#484440', wall: '#dccfb0', light: '#ece2c8', shade: '#b8a888', base: '#8c8880',
  roof: '#c8583c', roofLight: '#e88058', roofDark: '#943828', brick: '#7c4c40', brickDark: '#54342c',
  red: '#c8342c', redDark: '#8c2420', slate: '#545c68', slateLight: '#747c88', blue: '#3860b0', paint: '#a83048',
  paving: '#ccc8bc', pavingLine: '#aca8a0', shadow: 'rgba(40,40,72,.25)',
};

const eavesOf = (tile: number) => 2 * tile + 4;

/** Draws the whole building with its top-left corner at (ox, oy). */
export function drawPumping(c: Ctx, b: Building, ox: number, oy: number, tile: number) {
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };
  const width = b.rows[0].length * tile;
  const height = b.rows.length * tile;
  const eaves = eavesOf(tile);
  const ground = height - 11;

  // Hipped roof
  r(C.roof, 0, 0, width, eaves);
  for (let y = 0; y < eaves; y++) {
    const slope = Math.min(y, eaves - y) + 4;
    r(C.roofLight, 0, y, slope, 1);
    r(C.roofDark, width - slope, y, slope, 1);
    if (y < eaves / 2) r(C.roofLight, slope, y, width - slope * 2, 1);
  }
  for (let y = 5; y < eaves; y += 6)
    for (let x = 26 + (y % 4); x < width - 26; x += 8) r(y < eaves / 2 ? C.roof : C.roofDark, x, y, 5, 1);
  r(C.roofDark, 22, eaves / 2, width - 44, 2);
  r(C.roofDark, 0, 0, width, 1);

  // Front: blocks of pale stone
  r(C.wall, 0, eaves, width, ground - eaves);
  for (let y = eaves + 16, row = 0; y < ground; y += 7, row++) {
    r(C.shade, 10, y, width - 20, 1);
    for (let x = 16 + (row % 2) * 9; x < width - 12; x += 18) {
      r(C.shade, x, y - 6, 1, 6);
      r(C.light, x + 2, y - 5, 9, 1);
    }
  }
  r(C.base, 0, ground - 4, width, 4);

  // Dark brick corners
  for (const x of [0, width - 10]) {
    r(C.brick, x, eaves + 10, 10, ground - eaves - 10);
    for (let y = eaves + 13, row = 0; y < ground; y += 4, row++) {
      r(C.brickDark, x, y, 10, 1);
      r(C.brickDark, x + 3 + (row % 2) * 4, y - 3, 1, 3);
    }
  }

  // Concrete top, with the block in the middle
  r(C.light, 0, eaves, width, 10);
  r(C.shade, 0, eaves + 5, width, 1);
  r(C.line, 0, eaves, width, 1);
  r(C.shade, 0, eaves + 9, width, 1);
  r(C.shadow, 0, eaves + 10, width, 2);
  r(C.shade, width / 2 - 10, eaves - 4, 20, 10);
  r(C.base, width / 2 - 7, eaves - 2, 14, 6);

  // Red metal door under its little slate canopy
  const door = width / 2 - 11;
  r(C.line, door - 1, eaves + 18, 24, ground - eaves - 18);
  r(C.red, door, eaves + 19, 22, ground - eaves - 19);
  r(C.redDark, door + 11, eaves + 19, 1, ground - eaves - 19);
  r(C.redDark, door, eaves + 27, 22, 1);
  r(C.line, door + 8, eaves + 36, 2, 2);
  r(C.slate, door - 4, eaves + 13, 30, 5);
  r(C.slateLight, door - 2, eaves + 13, 26, 2);
  r(C.shadow, door - 3, eaves + 18, 28, 2);

  // Graffiti: a scribble in blue over one in red
  const scribble = (color: string, x: number, y: number, ys: number[]) => {
    ys.forEach((dy, i) => {
      r(color, x + i * 2, y + dy, 2, 2);
      r(color, x + i * 2, y + Math.min(dy, ys[i + 1] ?? dy), 1, Math.abs(dy - (ys[i + 1] ?? dy)) + 1);
    });
  };
  scribble(C.blue, width / 2 + 16, eaves + 21, [3, 0, 2, 4, 1, 0, 3, 1, 2, 4, 2, 0, 3, 2, 1]);
  scribble(C.paint, width / 2 + 18, eaves + 29, [6, 0, 5, 1, 7, 2, 0, 6, 3, 1, 5, 0, 4]);

  // Thin antenna on the roof
  r(C.line, 24, -10, 1, eaves / 2 + 12);
  for (const y of [-7, -2]) r(C.line, 21, y, 7, 1);

  // Concrete step before the door
  r(C.paving, 0, ground, width, height - ground);
  r(C.pavingLine, 0, height - 1, width, 1);
  r(C.shadow, 0, ground, width, 2);
}
