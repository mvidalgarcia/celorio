/**
 * The house beside the ramp to the beach: two homes under one roof, one red and the other yellow, with corners and
 * ground floor of stone, and a walled yard in front. It really faces the square, to the south-east.
 */
import type { Building } from '../core/map.ts';
import { brush, chimney, GREEN, masonry, pane, RUBBLE, shrub } from './beachhouses.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  tile: '#d07858', tileLight: '#e89878', tileDark: '#a04c38', ridge: '#f0b090', line: '#5c3028', eaves: '#7c2c28',
  red: '#b83c38', redLight: '#cc5048', redDark: '#8c2828', yellow: '#dca840', yellowLight: '#ecc060', yellowDark: '#b48430',
  stone: '#d0ccc0', stoneLight: '#e8e4d8', stoneDark: '#a8a498', seam: '#8c887c',
  wood: '#6c3c2c', woodDark: '#40241c', glass: '#486078', glassLight: '#88b8d8',
  iron: '#28282c', ironLight: '#54545c', floor: '#c8c0b0', floorDark: '#b0a898', shadow: 'rgba(40,40,72,.25)',
};
const QUOINS = [C.seam, C.stone, C.stoneLight, C.stoneDark];

/** Designed for 7×9 tiles, over grass. */
export function drawTwoTone(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  // Roof with its ridge along the façade: the far slope is seen shorter
  r(C.line, 0, 7, 112, 48);
  r(C.tileLight, 1, 8, 110, 16);
  r(C.tile, 1, 27, 110, 24);
  for (let x = 3; x < 111; x += 4) {
    r(C.tile, x, 8, 1, 16);
    r(C.tileDark, x, 27, 1, 24);
    r(C.tileLight, x + 1, 27, 1, 24);
  }
  for (let y = 12; y < 51; y += 6) if (y < 22 || y > 28) for (let x = 3 + (y % 4); x < 110; x += 8) r(y < 24 ? C.tileDark : C.line, x, y, 2, 1);
  r(C.tileDark, 1, 24, 110, 3);
  for (let x = 1; x < 111; x += 6) r(C.ridge, x, 23, 5, 2);
  r(C.eaves, 0, 51, 112, 4);
  for (let x = 1; x < 111; x += 4) r(C.tileLight, x, 51, 2, 2);
  chimney(r, 14, 3, 18, C.stone, C.stoneDark);
  chimney(r, 88, 3, 18, C.stone, C.stoneDark);

  // Upper floor, a colour for each home, with corners of dressed stone
  r(C.red, 4, 55, 54, 27);
  r(C.yellow, 58, 55, 50, 27);
  for (let y = 60; y < 82; y += 5) {
    r(C.redLight, 14 + (y % 3) * 9, y, 7, 1);
    r(C.yellowLight, 62 + (y % 3) * 11, y, 7, 1);
  }
  r(C.redDark, 57, 55, 1, 27);
  r(C.yellowDark, 58, 55, 1, 27);
  // Ground floor of rough stone
  masonry(r, RUBBLE, 4, 82, 104, 28, 5, 8);
  r(C.stoneLight, 4, 81, 104, 2);
  r(C.stoneDark, 4, 83, 104, 1);
  masonry(r, QUOINS, 4, 55, 8, 55, 6, 16);
  masonry(r, QUOINS, 100, 55, 8, 55, 6, 16);
  r(C.shadow, 4, 55, 104, 4);

  // Windows with a stone frame and dark wood
  const window = (x: number, y: number, w: number, h: number) => {
    r(C.stoneDark, x - 3, y - 3, w + 6, h + 7);
    r(C.stoneLight, x - 3, y - 3, w + 5, h + 5);
    pane(r, C.wood, x, y, w, h);
  };
  window(25, 63, 18, 13);
  window(72, 63, 18, 13);
  window(18, 89, 18, 13);
  window(80, 89, 16, 13);
  // The two doors, side by side under the same lintel
  r(C.stoneLight, 42, 85, 32, 25);
  r(C.stoneDark, 42, 88, 32, 1);
  for (const x of [45, 60]) {
    r(C.woodDark, x, 89, 11, 21);
    r(C.wood, x + 1, 90, 9, 20);
    r(C.woodDark, x + 3, 92, 5, 7);
    r(C.glassLight, x + 4, 93, 3, 5);
    r('#e8c860', x + 8, 101, 1, 2);
  }
  r(C.iron, 57, 86, 2, 4); // lantern

  // Yard
  r(C.floor, 2, 110, 108, 20);
  for (let x = 2; x < 110; x += 12) r(C.floorDark, x, 110, 1, 20);
  r(C.floorDark, 2, 119, 108, 1);
  r(C.shadow, 4, 110, 104, 3);
  // White parasol with its table, and plants
  r(C.shadow, 15, 125, 19, 2);
  r('#c8c4bc', 13, 116, 22, 4);
  r('#fcfcf4', 14, 113, 20, 5);
  r('#fcfcf4', 18, 111, 12, 2);
  r(C.stoneDark, 24, 120, 1, 6);
  shrub(r, 84, 113, 15, 13, GREEN);

  // Wall of rough stone, the iron gate and the black one for the car
  const wall = (x: number, y: number, w: number) => {
    masonry(r, RUBBLE, x, y, w, 142 - y, 5, 8);
    r(C.stoneLight, x, y, w, 2);
    r(C.stoneDark, x, y + 2, w, 1);
    r(C.shadow, x, 142, w, 2);
  };
  for (const x of [0, 108]) {
    r(C.stoneDark, x, 104, 4, 22);
    r(C.stoneLight, x, 104, 3, 22);
  }
  wall(0, 125, 46);
  wall(78, 125, 18);
  wall(96, 121, 16);
  r(C.iron, 46, 125, 14, 2);
  r(C.iron, 46, 139, 14, 2);
  for (let x = 46; x < 60; x += 3) r(C.iron, x, 124, 1, 17);
  r(C.iron, 60, 123, 18, 19);
  r(C.ironLight, 61, 124, 16, 1);
  r(C.ironLight, 68, 125, 1, 16);
  r(C.shadow, 46, 142, 32, 2);
}
