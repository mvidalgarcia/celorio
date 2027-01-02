/**
 * Sewage pumping station, seen from its corner, on a rhombus: the front with the red door to the left, the one with the
 * round red grille and the green bins to the right, and a hipped roof on top.
 */
import type { Building } from '../core/map.ts';
import { drawGrilleFace, GRILLE } from './pumpingside.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  brick: '#7c4c40', brickDark: '#54342c',
  line: '#484440', wall: '#dccfb0', light: '#ece2c8', shade: '#b8a888', base: '#8c8880',
  red: '#c8342c', redDark: '#8c2420', slate: '#545c68', slateLight: '#747c88', blue: '#3860b0', paint: '#a83048',
  paving: '#ccc8bc', pavingLine: '#aca8a0', shadow: 'rgba(40,40,72,.25)',
};

const eavesOf = (tile: number) => 2 * tile + 4;

/** The face with the door, head on, 7×6 tiles: only what is under the eaves is used. */
function drawDoorFace(c: Ctx, tile: number) {
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const width = 7 * tile;
  const height = 6 * tile;
  const eaves = eavesOf(tile);
  const ground = height - 11;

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

  // Concrete step before the door
  r(C.paving, 0, ground, width, height - ground);
  r(C.pavingLine, 0, height - 1, width, 1);
  r(C.shadow, 0, ground, width, 2);
}

/** Width of each face as drawn, how much it rises towards its far end, the foot of the corner and the height of a wall. */
const F = 80, R = 40, A = 80, WALL = 60;
/** Pixels above the corner tile of the building left empty: it is 10×9 tiles. */
const TOP = 4;
/** First column of the grille face that is used. */
const CUT = 22;

/** Centre of the round grille, from the top-left corner of the building. */
export const grilleOf = () => {
  const x = GRILLE.x - CUT;
  return { x: F + x, y: TOP + A - Math.round((R * (x + 0.5)) / F) + GRILLE.y - eavesOf(16) };
};

export function drawPumping(c: Ctx, _b: Building, ox: number, top: number, tile: number) {
  const oy = top + TOP;
  const face = (draw: (f: Ctx, t: number) => void) => {
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [7 * tile, 6 * tile];
    draw(canvas.getContext('2d')!, tile);
    return canvas;
  };
  const [door, grille] = [face(drawDoorFace), face(drawGrilleFace)];
  const px = (color: string, x: number, y: number, w = 1, h = 1) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };
  // Column by column, so that the pixels stay sharp
  const eaves = eavesOf(tile);
  for (let x = 0; x < F; x++) {
    const dy = Math.round((R * (x + 0.5)) / F);
    c.drawImage(door, Math.floor(((x + 0.5) * door.width) / F), eaves, 1, WALL, ox + x, oy + A - R + dy, 1, WALL);
    px('rgba(40,40,72,.16)', x, A - R + dy, 1, WALL);
    c.drawImage(grille, CUT + x, eaves, 1, WALL, ox + F + x, oy + A - dy, 1, WALL);
  }
  px(C.line, F - 1, A, 2, WALL);

  // Hipped roof: four slopes that meet at the apex
  type Pt = [number, number];
  const apex: Pt = [F, A - R - 14], west: Pt = [0, A - R], south: Pt = [F, A], east: Pt = [2 * F, A - R], north: Pt = [F, A - 2 * R];
  const inside = (p: Pt, a: Pt, b: Pt, d: Pt) => {
    const sides = ([[a, b], [b, d], [d, a]] as [Pt, Pt][]).map(([u, v]) => (p[0] - v[0]) * (u[1] - v[1]) - (u[0] - v[0]) * (p[1] - v[1]));
    return !(sides.some((n) => n < 0) && sides.some((n) => n > 0));
  };
  const slopes: [Pt, Pt, string, number][] = [[north, west, '#e88058', 1], [north, east, '#d46844', -1], [west, south, '#c8583c', 1], [south, east, '#a84430', -1]];
  for (let y = 0; y <= A; y++)
    for (let x = 0; x < 2 * F; x++) {
      const slope = slopes.find(([a, b]) => inside([x + 0.5, y + 0.5], a, b, apex));
      if (!slope) continue;
      const row = y - slope[3] * Math.floor(x / 2);
      px(((row % 6) + 6) % 6 === 0 && x % 9 ? '#943828' : slope[2], x, y);
    }
  const line = (a: Pt, b: Pt, color: string) => {
    const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
    for (let i = 0; i <= n; i++) px(color, Math.round(a[0] + ((b[0] - a[0]) * i) / n), Math.round(a[1] + ((b[1] - a[1]) * i) / n));
  };
  for (const p of [west, south, east, north]) line(apex, p, '#7c2c20');
  for (const [a, b] of [[west, north], [north, east], [west, south], [south, east]] as [Pt, Pt][]) line(a, b, C.line);

  // Thin antenna on the roof
  px(C.line, 52, -TOP, 1, 30);
  for (const y of [-1, 4]) px(C.line, 49, y, 7, 1);
}
