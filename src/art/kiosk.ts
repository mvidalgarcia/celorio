/** La Rotonda kiosk: green hut with a striped awning, vending machines, and magazines and beach toys outside. */
import type { Building } from '../core/map.ts';
import { write } from './lettering.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  roof: '#d8c08c', roofLight: '#ecdcb0', roofDark: '#a88c54', green: '#1c5440', greenLight: '#2c7458', greenDark: '#103428',
  stripe: '#f4f4e4', awning: '#2c8060', white: '#fcfcf4', red: '#d02c30', redDark: '#8c1c24', redLight: '#f06058',
  hollow: '#2c2830', glass: '#485468', steel: '#b8bcc8', steelDark: '#787c8c', orange: '#f08c30', yellow: '#f8d038',
  pink: '#f070b0', pinkDark: '#c04888', blue: '#3c80d8', sky: '#80c8f0', lime: '#a0dc48', purple: '#9858c0',
  paving: '#dccdb0', pavingLine: '#c8b898', shadow: 'rgba(40,40,72,.25)',
};

/** Draws the whole kiosk with its top-left corner at (ox, oy). Designed for 6×4 tiles. */
export function drawKiosk(c: Ctx, b: Building, ox: number, oy: number, tile: number) {
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };
  const width = b.rows[0].length * tile;
  const height = b.rows.length * tile;
  const ground = height - 9;

  // Flat roof with its fascia
  r(C.roofDark, 0, 0, width, 17);
  r(C.roof, 1, 1, width - 2, 11);
  r(C.roofLight, 1, 1, width - 2, 1);
  r(C.roofLight, 0, 12, width, 1);
  r(C.roof, 0, 13, width, 3);

  // Hut and the hollow of the counter
  r(C.green, 0, 17, width, ground - 17);
  r(C.greenLight, 0, 17, 1, ground - 17);
  r(C.greenDark, width - 2, 17, 2, ground - 17);
  r(C.greenDark, 0, ground - 3, width, 3);
  r(C.hollow, 39, 30, 51, ground - 33);
  for (let x = 41, i = 0; x < 88; x += 4, i++) r([C.orange, C.yellow, C.red, C.sky][i % 4], x, 35 + (i % 2), 3, 4);
  r(C.greenLight, 39, ground - 10, 51, 2);

  // Notices on the wall and two vending machines
  r(C.white, 2, 36, 3, 4);
  r(C.orange, 2, 42, 3, 3);
  for (const x of [7, 23]) {
    r(C.redDark, x, 32, 15, ground - 33);
    r(C.red, x, 32, 14, ground - 34);
    r(C.redLight, x, 32, 1, ground - 34);
  }
  for (let y = 38; y < 47; y += 4) for (let x = 9; x < 19; x += 3) r(y === 38 ? C.white : C.steel, x, y, 2, 3);
  r(C.hollow, 25, 37, 8, 11);
  r(C.glass, 26, 38, 2, 9);
  r(C.steel, 34, 40, 2, 3);

  // Striped awning, with the name on its valance
  for (let y = 17; y < 23; y++)
    for (let x = 1; x < width - 1; x++) r(x % 6 < 3 ? C.awning : C.stripe, x, y, 1, 1);
  r(C.white, 0, 23, width, 1);
  r(C.green, 0, 24, width, 10);
  for (let x = 0; x < width; x += 6) r(C.green, x + 1, 34, 4, 1);
  r(C.shadow, 1, 35, width - 2, 2);
  write(r, 'KIOSKO LA ROTONDA', C.white, 8, 25);

  // Pavement
  r(C.paving, 0, ground, width, height - ground);
  r(C.pavingLine, 0, height - 1, width, 1);
  for (let x = 12; x < width; x += 16) r(C.pavingLine, x, ground, 1, height - ground);
  r(C.shadow, 0, ground, width, 2);

  // Two stands of magazines, with an ice cream board in between
  const covers = [C.pink, C.white, C.yellow, C.sky, C.red, C.lime, C.orange];
  const stand = (x: number, top: number, columns: number) => {
    r(C.shadow, x, height - 3, columns * 4 + 3, 2);
    r(C.steel, x, top, columns * 4 + 1, height - 4 - top);
    for (let y = top + 1, row = 0; y < height - 6; y += 5, row++)
      for (let i = 0; i < columns; i++) {
        const cover = covers[(row * 3 + i * 2 + columns) % covers.length];
        r(cover, x + 1 + i * 4, y, 3, 4);
        r(C.hollow, x + 1 + i * 4, y + 2, 2, 1);
      }
    r(C.steelDark, x + 1, height - 4, 2, 2);
    r(C.steelDark, x + columns * 4 - 2, height - 4, 2, 2);
  };
  stand(37, 40, 2);
  stand(61, 41, 3);
  r(C.shadow, 48, height - 3, 11, 2);
  r(C.blue, 48, 43, 10, height - 46);
  r(C.red, 48, 43, 10, 4);
  r(C.white, 50, 44, 6, 1);
  for (const [x, y, color] of [[49, 49, C.orange], [52, 49, C.pink], [55, 49, C.yellow], [49, 54, C.white], [52, 54, C.lime], [55, 54, C.red]] as const)
    r(color, x, y, 2, 3);

  // Fishing nets for the beach and a pink folding chair
  for (const [x, y, color] of [[76, 41, C.lime], [81, 39, C.yellow], [86, 42, C.purple]] as const) {
    r(C.steel, x + 2, y + 4, 1, height - 8 - y);
    r(color, x, y + 1, 5, 4);
    r(color, x + 1, y, 3, 6);
  }
  r(C.shadow, 80, height - 3, 12, 2);
  r(C.pink, 82, 48, 9, 6);
  r(C.pinkDark, 81, 55, 10, 2);
  for (const x of [81, 90]) r(C.steelDark, x, 48, 1, height - 51);
}
