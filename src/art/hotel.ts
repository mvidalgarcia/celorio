/** Hotel A Mares: a hipped roof with solar panels, a glass balcony all along the front and the restaurant below, behind its awnings. */
import type { Building } from '../core/map.ts';
import { write } from './lettering.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  tile: '#d8704c', tileLight: '#f09470', tileDark: '#a84c34', ridge: '#f8b494', eaves: '#8c4c34', line: '#50342c',
  brick: '#9c5c40', brickDark: '#744030', panel: '#283454', panelLight: '#485c8c', panelLine: '#8c9cb8',
  wall: '#e4e4e4', wallLight: '#f4f4f0', wallDark: '#bcbcc0', cream: '#ecdcb8', creamDark: '#c8b48c',
  frame: '#3c3c44', glass: '#3c4c60', glassLight: '#8cacc4', rail: 'rgba(168,220,212,.72)', railLight: '#e0f8f4', railDark: '#7cb4ac',
  awning: '#2c2c34', awningLight: '#484854', awningDark: '#1c1c24', white: '#fcfcf4', stone: '#8c6c4c', stoneLight: '#ac8860', stoneDark: '#68503c',
  leaf: '#3c8c44', leafLight: '#68b450', shadow: 'rgba(40,40,72,.28)',
};

/** Designed for 13×11 tiles. */
export function drawHotel(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };
  const [W, EAVES, FLOOR, GROUND] = [208, 82, 126, 176];

  // Hipped roof, with its four slopes
  const mid = 40;
  for (let y = 4; y < EAVES; y++) {
    const from = y < mid ? y - 4 : Math.round(((EAVES - y) * 36) / (EAVES - mid));
    r(C.tileLight, 0, y, from, 1);
    r(y < mid ? C.tileDark : C.tile, from, y, W - from * 2, 1);
    r(C.tileDark, W - from, y, from, 1);
    const line = y % 5 === 0;
    for (let x = (Math.floor(y / 5) % 2) * 3; x < W; x += 6) {
      const near = x >= from && x < W - from;
      if (line) r(near ? (y < mid ? C.tile : C.tileDark) : C.tile, x, y, 4, 1);
      else if (near && y > mid && y % 5 === 2) r(C.tileLight, x + 2, y, 2, 1);
    }
    r(C.ridge, from, y, 2, 1);
    r(C.ridge, W - from - 2, y, 2, 1);
  }
  r(C.ridge, 36, mid - 2, W - 72, 3);
  r(C.tileDark, 36, mid + 1, W - 72, 1);
  // Solar panels on the slope that faces south
  for (const [x, n] of [[66, 3], [122, 2]])
    for (let i = 0; i < n; i++) {
      r(C.panelLine, x + i * 17, 49, 16, 21);
      r(C.panel, x + i * 17 + 1, 50, 14, 19);
      r(C.panelLight, x + i * 17 + 2, 51, 5, 3);
      r(C.panelLine, x + i * 17 + 8, 50, 1, 19);
      r(C.panelLine, x + i * 17 + 1, 59, 14, 1);
    }
  // Brick chimney
  r(C.shadow, 50, 34, 5, 20);
  r(C.brick, 38, 12, 13, 40);
  r(C.brickDark, 46, 12, 5, 40);
  for (let y = 16; y < 52; y += 4) r(C.brickDark, 38, y, 13, 1);
  r(C.line, 36, 8, 17, 4);
  r(C.tileLight, 36, 7, 17, 2);
  r(C.eaves, 0, EAVES, W, 4);
  r(C.line, 0, EAVES + 3, W, 1);

  // Bedrooms, with the balcony in front
  r(C.wall, 6, EAVES + 4, W - 12, FLOOR - EAVES - 4);
  r(C.wallLight, 56, EAVES + 4, 96, FLOOR - EAVES - 4);
  r(C.wallDark, 55, EAVES + 4, 1, FLOOR - EAVES - 4);
  r(C.wallDark, 152, EAVES + 4, 2, FLOOR - EAVES - 4);
  r(C.shadow, 6, EAVES + 4, W - 12, 4);
  for (const [x, w] of [[18, 26], [64, 24], [116, 26], [164, 26]]) {
    r(C.frame, x, EAVES + 11, w, 32);
    r(C.glass, x + 2, EAVES + 13, w - 4, 30);
    r(C.glassLight, x + 3, EAVES + 14, 5, 11);
    r(C.frame, x + Math.floor(w / 2) - 1, EAVES + 13, 2, 30);
  }
  r(C.rail, 2, FLOOR - 18, W - 4, 16);
  r(C.railLight, 2, FLOOR - 18, W - 4, 1);
  for (let x = 2; x < W; x += 29) r(C.railDark, x, FLOOR - 18, 1, 16);
  for (const x of [54, 103, 152]) {
    r(C.cream, x, FLOOR - 19, 4, 19);
    r(C.creamDark, x + 3, FLOOR - 19, 1, 19);
  }
  r(C.cream, 0, FLOOR - 2, W, 8);
  r(C.creamDark, 0, FLOOR + 5, W, 1);

  // Restaurant: dark glass between stone pillars
  r(C.wall, 6, FLOOR + 6, W - 12, GROUND - FLOOR - 6);
  r(C.shadow, 6, FLOOR + 6, W - 12, 5);
  for (const [x, w] of [[12, 42], [66, 30], [112, 30], [156, 40]]) {
    r(C.frame, x, FLOOR + 12, w, GROUND - FLOOR - 14);
    for (let k = 0; k < w - 4; k += 13) {
      const long = Math.min(11, w - 3 - k);
      r(C.glass, x + 2 + k, FLOOR + 14, long, GROUND - FLOOR - 18);
      r(C.glassLight, x + 3 + k, FLOOR + 16, 3, 12);
    }
  }
  for (const x of [56, 98, 144]) {
    r(C.stoneDark, x, FLOOR + 6, 10, GROUND - FLOOR - 6);
    for (let y = FLOOR + 6, i = 0; y < GROUND - 1; y += 4, i++) {
      const cut = i % 2 ? 6 : 3;
      r(C.stoneLight, x, y, cut, 3);
      r(C.stone, x + cut + 1, y, 9 - cut, 3);
    }
  }
  // Way in, with its light on
  r('#f0c878', 101, FLOOR + 8, 4, 2);
  // Black awnings on both sides, with the name
  for (const x of [2, 150]) {
    for (let y = 0; y < 18; y++) r(y < 2 ? C.awningLight : C.awning, x + Math.max(0, 3 - (y >> 2)), FLOOR + 5 + y, 56 - 2 * Math.max(0, 3 - (y >> 2)), 1);
    for (let k = 7; k < 54; k += 8) r(C.awningLight, x + k, FLOOR + 7, 1, 8);
    r(C.awningDark, x, FLOOR + 15, 56, 10);
    write(r, 'A MARES', C.white, x + 9, FLOOR + 17);
    r(C.shadow, x + 2, FLOOR + 25, 52, 3);
  }
  // Pots beside the door
  for (const x of [58, 146]) {
    r(C.awning, x, GROUND - 7, 7, 6);
    r(C.leaf, x - 1, GROUND - 14, 9, 8);
    r(C.leafLight, x + 1, GROUND - 13, 3, 3);
  }
  r(C.stoneDark, 6, GROUND - 2, W - 12, 2);
}
