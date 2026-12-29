/** Peñamesada supermarket: shop windows and signs at street level, and flats with balconies above. */
import type { Building } from '../core/map.ts';
import { write } from './lettering.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  line: '#484440', roof: '#c8603c', roofLight: '#e08858', roofDark: '#943c28', gutter: '#50484c',
  cream: '#f4e6c0', creamLight: '#fcf4dc', creamShade: '#d4c094', green: '#a8d0c4', greenShade: '#88b4a8',
  shutter: '#54403c', shutterDark: '#3c2c2c', rail: '#302c38', wood: '#c88c48', woodLight: '#e8b068',
  leaf: '#3c8c44', leafLight: '#68b450', flower: '#e84870', pot: '#b8583c', potDark: '#8c3c2c',
  sign: '#1c5040', signDark: '#103428', white: '#fcfcf4', frame: '#a8b8d0', frameDark: '#7084a0', glass: '#344458',
  glassLight: '#6c88a4', red: '#d83c34', orange: '#f08c30', yellow: '#f8c828', yellowDark: '#c89418', blue: '#3c78d0',
  stone: '#c89c84', stoneLight: '#e0bca0', stoneDark: '#94685c', steel: '#b4b8c4', steelDark: '#787c8c',
  paving: '#dccdb0', pavingLine: '#c8b898', shadow: 'rgba(40,40,72,.25)',
};

/** Draws the whole building with its top-left corner at (ox, oy). Designed for 11 tiles wide. */
export function drawMarket(c: Ctx, b: Building, ox: number, oy: number, tile: number) {
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };
  const width = b.rows[0].length * tile;
  const height = b.rows.length * tile;
  const ground = height - 10;
  const eaves = ground - 84;
  const floor = eaves + 36; // slab between the flats and the shop
  const plinth = ground - 12;

  // Hipped roof
  r(C.roof, 0, 0, width, eaves);
  const ridge = Math.round(eaves / 2);
  for (let y = 0; y < eaves; y++) {
    const slope = Math.min(y, eaves - y) + 4;
    if (y < ridge) r(C.roofLight, slope, y, width - slope * 2, 1);
    r(C.roofLight, 0, y, slope, 1);
    r(C.roofDark, width - slope, y, slope, 1);
  }
  for (let y = 5; y < eaves - 4; y += 6) {
    const slope = Math.min(y, eaves - y) + 8;
    for (let x = slope + (y % 4); x < width - slope - 4; x += 8) r(y < ridge ? C.roof : C.roofDark, x, y, 5, 1);
  }
  r(C.roofDark, ridge + 4, ridge, width - ridge * 2 - 8, 2);
  r(C.roofDark, 0, 0, width, 1);
  r(C.gutter, 0, eaves - 3, width, 3);

  // Flats: green walls with a window, and recessed balconies in between
  r(C.green, 0, eaves, width, floor - eaves);
  for (const x of [13, 97]) {
    r(C.creamLight, x, eaves + 7, 22, 22);
    r(C.creamShade, x, eaves + 28, 22, 1);
    r(C.shutter, x + 3, eaves + 10, 16, 16);
    for (let y = eaves + 11; y < eaves + 26; y += 2) r(C.shutterDark, x + 3, y, 16, 1);
  }
  for (const x of [46, 130]) {
    r(C.cream, x, eaves, 40, floor - eaves);
    r(C.creamShade, x, eaves, 3, floor - eaves);
    r(C.shutter, x + 9, eaves + 8, 24, floor - eaves - 8);
    for (let y = eaves + 9; y < floor; y += 2) r(C.shutterDark, x + 9, y, 24, 1);
    r(C.line, x + 21, eaves + 8, 1, floor - eaves - 8);
    // Railing, with wavy boards and flowerpots
    for (let i = 1; i < 40; i += 3) r(C.rail, x + i, floor - 15, 1, 15);
    r(C.wood, x - 1, floor - 17, 42, 2);
    r(C.woodLight, x - 1, floor - 17, 42, 1);
    for (const [from, y] of [[2, 11], [21, 8]])
      for (let i = 0; i < 17; i++) r(C.woodLight, x + from + i, floor - y - Math.round(Math.sin((i / 16) * Math.PI) * 3), 1, 2);
    for (const i of [6, 27]) {
      r(C.pot, x + i, floor - 4, 6, 4);
      r(C.leaf, x + i - 1, floor - 8, 8, 4);
      r(C.leafLight, x + i + 1, floor - 9, 3, 2);
      r(C.flower, x + i, floor - 8, 2, 2);
      r(C.flower, x + i + 5, floor - 7, 2, 2);
    }
  }
  r(C.shadow, 0, eaves, width, 4);

  // Shop wall and rustic stone plinth
  r(C.cream, 0, floor, width, plinth - floor);
  r(C.creamLight, 0, floor, width, 3);
  r(C.shadow, 0, floor + 3, width, 2);
  r(C.stoneDark, 0, plinth, width, ground - plinth);
  for (let row = 0; row < 3; row++)
    for (let x = -((row * 5) % 9), i = row; x < width; i++) {
      const w = 7 + ((i * 5) % 4);
      const [from, to] = [Math.max(0, x), Math.min(width, x + w)];
      r(i % 3 ? C.stone : C.stoneLight, from, plinth + 1 + row * 4, to - from, 3);
      x += w + 1;
    }

  // Signs
  const signs = floor + 5;
  r(C.creamShade, 38, signs, 64, 12);
  r(C.white, 38, signs, 64, 11);
  write(r, 'Supermercado', C.sign, 41, signs + 2);
  r(C.white, 105, signs - 1, 57, 13);
  r(C.signDark, 106, signs, 55, 11);
  r(C.sign, 106, signs, 55, 10);
  write(r, 'PEÑAMESADA', C.white, 109, signs + 2);

  // Shop windows, papered with offers
  const top = signs + 14;
  const shopWindow = (x: number, w: number) => {
    r(C.frameDark, x, top, w, plinth - top);
    r(C.frame, x, top, w - 1, plinth - top - 1);
    r(C.glass, x + 2, top + 2, w - 4, plinth - top - 4);
    r(C.frame, x + 2, top + 6, w - 4, 1);
    r(C.frame, x + w / 2 - 1, top + 2, 1, 4);
    r(C.glassLight, x + 3, top + 3, 4, 1);
    r(C.creamLight, x - 1, plinth - 1, w + 2, 2);
  };
  const poster = (x: number, w: number, color: string, drink: string) => {
    r(color, x, top + 8, w, plinth - top - 11);
    r(C.white, x + 1, top + 9, w - 2, 1);
    r(drink, x + w / 2 - 1, top + 12, 2, plinth - top - 16);
    r(drink, x + w / 2 - 2, top + 14, 4, plinth - top - 18);
  };
  shopWindow(4, 24);
  poster(7, 8, C.leaf, C.yellow);
  poster(17, 8, C.white, C.red);
  shopWindow(42, 32);
  poster(45, 8, C.line, C.red);
  poster(54, 8, C.white, C.orange);
  poster(63, 8, C.red, C.yellow);
  shopWindow(106, 24);
  poster(109, 18, C.potDark, C.orange);

  // Yellow arrow of the Way of St James
  r(C.yellow, 30, top + 7, 5, 3);
  for (let i = 0; i < 4; i++) r(C.yellow, 34 + i, top + 5 + i, 1, 7 - i * 2);

  // Downpipe
  r(C.creamShade, 87, eaves, 3, floor - eaves);
  r(C.creamLight, 87, eaves, 1, floor - eaves);
  r(C.creamShade, 87, floor, 17, 2);
  r(C.creamShade, 102, floor, 3, ground - floor);
  r(C.creamLight, 102, floor, 1, ground - floor);

  // Door, with the folding gate drawn back
  r(C.frameDark, 134, top - 1, 20, ground - top + 1);
  r(C.shutterDark, 136, top + 1, 16, ground - top - 1);
  r(C.glass, 138, top + 3, 9, ground - top - 5);
  r(C.glassLight, 139, top + 4, 2, 12);
  for (let x = 148; x < 153; x += 2) r(C.steel, x, top + 1, 1, ground - top - 1);
  r(C.steel, 134, ground - 2, 20, 2);

  // Noticeboard and post box
  r(C.wood, 156, top + 2, 9, 11);
  r(C.creamLight, 157, top + 3, 7, 9);
  r(C.steelDark, 158, top + 5, 4, 1);
  r(C.steelDark, 158, top + 7, 5, 1);
  r(C.yellowDark, 167, top + 3, 8, 12);
  r(C.yellow, 167, top + 3, 7, 11);
  r(C.line, 168, top + 5, 5, 1);
  r(C.blue, 169, top + 8, 3, 2);

  // Pavement
  r(C.paving, 0, ground, width, height - ground);
  r(C.pavingLine, 0, height - 1, width, 1);
  for (let x = 12; x < width; x += 16) r(C.pavingLine, x, ground, 1, height - ground);
  r(C.shadow, 0, ground, width, 2);

  // Ice cream board
  const board = height - 23;
  r(C.shadow, 92, board + 20, 13, 2);
  r(C.steelDark, 91, board + 18, 1, 4);
  r(C.steelDark, 101, board + 18, 1, 4);
  r(C.blue, 90, board, 13, 19);
  r(C.white, 91, board + 1, 11, 3);
  r(C.red, 93, board + 2, 7, 1);
  for (const [x, y, color] of [[92, 6, C.orange], [96, 6, C.flower], [100, 6, C.yellow], [92, 12, C.white], [96, 12, C.leafLight], [100, 12, C.red]] as const) {
    r(color, x, board + y, 2, 3);
    r(C.woodLight, x, board + y + 3, 1, 1);
  }

  // Trolley of plants for sale
  const rack = height - 28;
  r(C.shadow, 112, rack + 25, 21, 2);
  for (const y of [8, 16, 24]) {
    r(C.potDark, 113, rack + y - 2, 17, 2);
    r(C.leaf, 113, rack + y - 5, 17, 3);
    for (let x = 114; x < 129; x += 4) r(C.leafLight, x, rack + y - 6, 2, 2);
    for (let x = 116; x < 129; x += 5) r(y === 16 ? C.yellow : C.flower, x, rack + y - 6, 2, 2);
    r(C.steel, 112, rack + y, 19, 1);
  }
  for (const x of [111, 131]) r(C.steel, x, rack, 1, 26);
  r(C.steel, 111, rack, 21, 1);
  for (const x of [112, 129]) r(C.line, x, rack + 25, 2, 2);

  // Flowerpots beside the door
  for (const [x, h] of [[157, 9], [166, 12]]) {
    r(C.shadow, x, height - 3, 9, 2);
    r(C.leaf, x + 1, height - 8 - h, 5, h);
    r(C.leafLight, x, height - 6 - h, 2, h - 4);
    r(C.leafLight, x + 4, height - 7 - h, 2, 4);
    r(C.pot, x, height - 8, 7, 6);
    r(C.potDark, x, height - 8, 7, 1);
  }
}
