/** Dining room of the Chiki Bar: a wooden porch closed with windows over a low stone wall, and the fenced corner beside it. */
import type { Building } from '../core/map.ts';
import { write } from './lettering.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  tile: '#8c4c34', tileLight: '#a86444', tileDark: '#683424', wood: '#4c2c20', woodLight: '#70442c', woodDark: '#301a12',
  glass: '#7898a8', glassLight: '#c0dce4', inside: '#e8c890', lamp: '#fff0b0', cloth: '#f8f4ec', clothRed: '#c84840', floor: '#a07850',
  stone: '#b0a088', stoneLight: '#ccbea4', stoneDark: '#8c7c68', seam: '#6c6050', shadow: 'rgba(40,40,72,.28)',
  canvas: '#f0e6c8', canvasStripe: '#d8b878', slat: '#70584c', slatLight: '#8c7464', slatDark: '#483830', sign: '#f8f8f4', ink: '#383840',
  pot: '#b85c38', potDark: '#8c4028', leaf: '#4c9848', leafDark: '#2c6c38', leafLight: '#84c45c', flower: '#e8c850',
};

const painter = (c: Ctx, ox: number, oy: number) => (color: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = color;
  c.fillRect(ox + x, oy + y, w, h);
};
type Rect = ReturnType<typeof painter>;

function masonry(r: Rect, x0: number, y0: number, w: number, h: number) {
  r(C.seam, x0, y0, w, h);
  for (let y = 0, row = 0; y < h; y += 5, row++)
    for (let x = row % 2 ? -4 : 0; x < w; x += 8) {
      const [from, to] = [Math.max(0, x), Math.min(w, x + 7)];
      if (to > from) r([C.stone, C.stoneLight, C.stoneDark][(x * 5 + row * 7 + 40) % 3], x0 + from, y0 + y, to - from, Math.min(4, h - y));
    }
}

function planter(r: Rect, x: number, y: number, w: number) {
  r(C.pot, x, y, w, 6);
  r(C.potDark, x, y + 5, w, 1);
  for (let i = 0; i < w; i += 3) {
    r(C.leafDark, x + i, y - 4, 3, 4);
    r(C.leaf, x + i, y - 5 - (i % 2), 2, 4);
    r(C.leafLight, x + i, y - 5, 1, 2);
  }
  r(C.flower, x + 2, y - 6, 2, 2);
}

/** Designed for 8×8 tiles, with its front on the road. */
export function drawDiningRoom(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  const [wide, high] = [128, 128];
  const eaves = 66;
  // Roof with its ridge along the road
  for (let y = 0; y < eaves; y++) {
    const sunny = y > 26;
    r(sunny ? C.tile : C.tileDark, 0, y, wide, 1);
    if (y % 6 === 5) r(sunny ? C.tileDark : C.wood, 0, y, wide, 1);
    else for (let x = y % 12 < 6 ? 0 : 3; x < wide; x += 6) r(sunny ? C.tileLight : C.tile, x, y, 2, 1);
  }
  r(C.tileLight, 0, 25, wide, 3);
  for (let x = 4; x < wide; x += 8) r(C.tileDark, x, 25, 1, 3);
  for (const x of [0, wide - 2]) r(C.woodDark, x, 0, 2, eaves);
  r(C.wood, 0, eaves, wide, 5);
  r(C.woodLight, 0, eaves, wide, 1);
  r(C.woodDark, 0, eaves + 4, wide, 1);

  // Windows all along the front, with the tables laid behind them
  const [top, sill] = [eaves + 5, 108];
  r(C.wood, 2, top, wide - 4, sill - top);
  r(C.shadow, 2, top, wide - 4, 3);
  const pane = 18;
  for (let i = 0; i < 6; i++) {
    const x = 5 + i * 20;
    r(C.inside, x, top + 4, pane, sill - top - 6);
    r(C.floor, x, sill - 9, pane, 7);
    r(C.lamp, x + 7, top + 10, 4, 3);
    r(C.woodDark, x + 8, top + 4, 1, 6);
    // Table with its cloth, a chair on each side and the glasses
    r(C.woodDark, x + 1, sill - 15, 2, 13);
    r(C.woodDark, x + pane - 3, sill - 15, 2, 13);
    r(C.cloth, x + 4, sill - 13, 10, 7);
    r(i % 2 ? C.clothRed : C.cloth, x + 4, sill - 13, 10, 3);
    r(C.glassLight, x + 6, sill - 16, 2, 3);
    r(C.leafDark, x + 10, sill - 18, 2, 5);
    // Panes, with the sky on them
    c.globalAlpha = 0.34;
    r(C.glass, x, top + 4, pane, sill - top - 6);
    c.globalAlpha = 0.75;
    for (let d = 0; d < 9; d++) r(C.glassLight, x + 11 - d, top + 5 + d * 2, 3, 2);
    c.globalAlpha = 1;
    r(C.wood, x, top + 11 + 4, pane, 1);
    r(C.woodLight, x - 2, top, 1, sill - top);
    r(C.woodDark, x + pane, top, 1, sill - top);
  }
  r(C.woodLight, 0, sill - 2, wide, 2);
  r(C.woodDark, 0, sill, wide, 1);
  masonry(r, 0, sill + 1, wide, high - sill - 1);
  r(C.shadow, 0, high - 1, wide, 1);
}

/** The corner at the crossroads: canvas over a fence of slats, with flower pots. Designed for 4×5 tiles. */
export function drawSlats(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = painter(c, ox, oy);
  const wide = 64;
  for (let x = 0; x < wide; x += 8) {
    r(C.canvas, x, 4, 5, 26);
    r(C.canvasStripe, x + 5, 4, 3, 26);
  }
  r(C.woodDark, 0, 3, wide, 1);
  for (let x = 0; x < wide; x += 8) r(C.canvas, x, 30, 6, 3);
  r(C.shadow, 0, 30, wide, 1);
  r(C.slatDark, 0, 33, wide, 38);
  for (let y = 36; y < 70; y += 6) {
    r(C.slat, 1, y, wide - 2, 4);
    r(C.slatLight, 1, y, wide - 2, 1);
  }
  for (const x of [0, 30, 61]) r(C.slatDark, x, 31, 3, 41);
  r(C.woodDark, 6, 37, 52, 19);
  r(C.sign, 7, 38, 50, 17);
  write(r, 'CHIKI', C.ink, 21, 39);
  write(r, 'BAR', C.ink, 26, 47);
  r(C.shadow, 0, 70, wide, 9);
  planter(r, 3, 72, 16);
  planter(r, 24, 72, 16);
  planter(r, 46, 72, 14);
}
