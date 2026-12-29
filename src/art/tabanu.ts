/** El Tábanu, guest house and restaurant over Palombina beach: a low house under a big roof, and its terrace. */
import type { Building } from '../core/map.ts';
import { write } from './lettering.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  roof: '#dc7440', roofLight: '#f09458', roofDark: '#b45028', ridge: '#f8b07c', gutter: '#843c24',
  wall: '#f8f4ea', wallShade: '#d8d0c0', frame: '#8c5430', frameDark: '#5c3420', glass: '#3c4c60', glassLight: '#7ca0bc',
  canvas: '#f4ecd8', canvasLight: '#fffaec', canvasShade: '#dccfb0', letters: '#7c5c48', red: '#d03430', redDark: '#9c2428',
  ochre: '#e8a830', white: '#fcfcf8', wood: '#b87840', woodDark: '#885028', leaf: '#3c8c44', leafLight: '#68b450',
  steel: '#a4acbc', steelDark: '#687080', chair: '#3c4048', chairLight: '#5c626c', line: '#a8a498',
  paving: '#d8d0c0', shadow: 'rgba(40,40,72,.25)',
};

/** Draws the whole house with its top-left corner at (ox, oy). Designed for 13×9 tiles. */
export function drawTabanu(c: Ctx, b: Building, ox: number, oy: number, tile: number) {
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };
  const width = b.rows[0].length * tile;
  const height = b.rows.length * tile;
  const ground = height - 4;
  const eaves = ground - 56;

  // Hipped roof: the slopes at the ends meet the ridge at an angle
  const ridge = Math.round(eaves / 2) - 4;
  for (let y = 0; y < eaves; y++) {
    const slope = y < ridge ? y : Math.round(((eaves - y) * ridge) / (eaves - ridge));
    r(y < ridge ? C.roofLight : C.roof, slope, y, width - slope * 2, 1);
    r(C.roofLight, 0, y, slope, 1);
    r(C.roofDark, width - slope, y, slope, 1);
  }
  for (let y = 4; y < eaves - 3; y += 5) {
    const slope = (y < ridge ? y : Math.round(((eaves - y) * ridge) / (eaves - ridge))) + 3;
    for (let x = slope + (y % 2) * 4; x < width - slope - 5; x += 8) r(y < ridge ? C.roof : C.roofDark, x, y, 5, 1);
  }
  r(C.ridge, ridge, ridge - 1, width - ridge * 2, 2);
  r(C.roofDark, ridge, ridge + 1, width - ridge * 2, 1);
  // Skylights of the attic rooms
  for (const x of [58, 98, 138]) {
    r(C.gutter, x, ridge + 13, 14, 14);
    r(C.glass, x + 1, ridge + 14, 12, 12);
    r(C.glassLight, x + 2, ridge + 15, 5, 4);
  }
  r(C.gutter, 0, eaves - 2, width, 2);

  // Wall with the sign
  r(C.wall, 0, eaves, width, ground - eaves);
  r(C.wallShade, width - 2, eaves, 2, ground - eaves);
  r(C.shadow, 0, eaves, width, 3);
  r(C.frameDark, 78, eaves + 3, 53, 12);
  r(C.red, 79, eaves + 4, 51, 10);
  write(r, 'EL TÁBANU', C.white, 83, eaves + 5);

  // Large windows, and the door in the middle
  const top = eaves + 32;
  for (const x of [8, 40, 114, 146, 178]) {
    r(C.frame, x, top, 24, ground - top - 5);
    r(C.glass, x + 2, top, 20, ground - top - 7);
    r(C.frame, x + 11, top, 2, ground - top - 6);
    r(C.glassLight, x + 3, top + 3, 3, 5);
    r(C.glassLight, x + 14, top + 3, 3, 5);
  }
  r(C.frameDark, 74, top, 30, ground - top);
  r(C.frame, 76, top, 26, ground - top);
  r(C.glass, 78, top, 10, ground - top - 4);
  r(C.glass, 90, top, 10, ground - top - 4);
  r(C.glassLight, 79, top + 3, 2, 8);
  r(C.glassLight, 91, top + 3, 2, 8);
  r(C.ochre, 0, ground - 4, 74, 4);
  r(C.ochre, 104, ground - 4, width - 104, 4);

  // Awning along the whole front, with a wavy valance
  const awning = eaves + 17;
  r(C.canvasLight, 3, awning, width - 6, 2);
  r(C.canvas, 3, awning + 2, width - 6, 6);
  for (let x = 33; x < width - 6; x += 34) r(C.canvasShade, x, awning, 1, 8);
  r(C.canvasShade, 2, awning + 8, width - 4, 1);
  r(C.canvasLight, 2, awning + 9, width - 4, 10);
  for (let x = 2; x < width - 2; x += 6) r(C.canvasLight, x + 1, awning + 19, 4, 1);
  write(r, 'BAR RESTAURANTE', C.letters, 67, awning + 10);
  for (const x of [12, 170]) {
    r(C.red, x, awning + 10, 26, 8);
    r(C.redDark, x, awning + 17, 26, 1);
    r(C.white, x + 4, awning + 13, 18, 1);
    r(C.white, x + 7, awning + 15, 12, 1);
  }
  r(C.shadow, 3, awning + 20, width - 6, 3);

  // Pavement and planters
  r(C.paving, 0, ground, width, height - ground);
  r(C.shadow, 0, ground, width, 1);
  for (const x of [54, 108]) {
    for (const i of [1, 9]) {
      r(C.leaf, x + i, height - 15, 7, 8);
      r(C.leafLight, x + i + 1, height - 15, 3, 3);
    }
    r(C.woodDark, x, height - 8, 17, 7);
    r(C.wood, x, height - 8, 16, 5);
  }
}

/** A table under a parasol, with its chairs. Designed for 2×2 tiles. */
export function drawParasol(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };
  r(C.shadow, 3, 27, 27, 4);
  for (const [x, back] of [[4, 4], [23, 27]]) {
    r(C.chair, back, 17, 1, 12);
    r(C.chairLight, x, 23, 5, 2);
    r(C.chair, x, 25, 1, 4);
    r(C.chair, x + 4, 25, 1, 4);
  }
  r(C.steelDark, 10, 23, 1, 7);
  r(C.steelDark, 21, 23, 1, 7);
  r(C.white, 9, 19, 14, 4);
  r(C.steel, 9, 23, 14, 1);
  r(C.steelDark, 13, 29, 6, 2);
  r(C.steel, 15, 14, 2, 16);
  // Canopy
  const halves = [2, 5, 8, 10, 12, 13, 14, 15, 15, 16, 16];
  halves.forEach((half, i) => {
    r(C.canvasLight, 16 - half, 2 + i, half, 1);
    r(C.canvas, 16, 2 + i, half, 1);
    r(C.canvasShade, 16 + Math.round(half / 2), 2 + i, half - Math.round(half / 2), 1);
    r(C.line, 16 - Math.round(half / 2), 2 + i, 1, 1);
    r(C.line, 16 + Math.round(half / 2), 2 + i, 1, 1);
  });
  for (let x = 0; x < 32; x += 8) r(C.canvasShade, x + 1, 13, 6, 2);
  r(C.steelDark, 15, 0, 2, 2);
}
