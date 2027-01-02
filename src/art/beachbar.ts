/** Palombina beach bar: three striped booths, like old bathing huts, and the tables of its terrace. */
import type { Building } from '../core/map.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  line: '#484858', white: '#fcfcf8', shade: '#d0d8e4', hollow: '#383444', steel: '#b8c0cc', steelDark: '#787f90',
  counter: '#e8e4d8', bin: '#e04838', binDark: '#a02c24', bag: '#302c38', skin: '#f8c8a0', hair: '#603820',
  chair: '#343c4c', chairLight: '#586478', glass: '#a8d8f0', coffee: '#8c5430', juice: '#f0a030', shadow: 'rgba(40,40,72,.25)',
};
/** Colour of the stripes of each booth, and the same in the shade. */
const BOOTHS = [['#dc3c38', '#a82824'], ['#48b04c', '#308038'], ['#3c7cd0', '#2858a0']];
const BOOTH = 32;

/** Draws the three booths from behind: their counters face the sea, to the north. With their top-left corner at (ox, oy). Designed for 6×3 tiles. */
export function drawBeachBar(c: Ctx, b: Building, ox: number, oy: number, tile: number) {
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };
  const height = b.rows.length * tile;
  const eaves = 15;
  const ground = height - 2;

  BOOTHS.forEach(([color, dark], i) => {
    const x0 = i * BOOTH;
    const mid = BOOTH / 2;
    // Walls
    for (let x = 1; x < BOOTH - 1; x++) {
      const striped = Math.floor((x + 1) / 4) % 2 === 0;
      r(striped ? color : C.white, x0 + x, eaves, 1, ground - eaves);
    }
    r(dark, x0 + 1, ground - 2, BOOTH - 2, 2);
    r(C.line, x0, eaves, 1, ground - eaves);
    r(C.line, x0 + BOOTH - 1, eaves, 1, ground - eaves);
    // Pointed roof: the stripes fan out from the tip
    for (let y = 1; y < eaves; y++) {
      const half = Math.round((y / eaves) * mid);
      for (let x = -half; x < half; x++) {
        const stripe = Math.floor(((x + 0.5) / half) * 4 + 4) % 2 === 0;
        r(stripe ? (x < 0 ? color : dark) : x < 0 ? C.white : C.shade, x0 + mid + x, y, 1, 1);
      }
      r(C.line, x0 + mid - half - 1, y, 1, 1);
      r(C.line, x0 + mid + half, y, 1, 1);
    }
    r(C.line, x0 + mid - 1, 0, 2, 1);
    r(C.line, x0, eaves, BOOTH, 1);
    r(C.shadow, x0 + 1, eaves + 1, BOOTH - 2, 2);
  });

  // A board across, a small vent and the cable from one to the next
  BOOTHS.forEach(([, dark], i) => {
    const x = i * BOOTH;
    r(dark, x + 1, 30, BOOTH - 2, 1);
    r(C.line, x + 11, 19, 10, 6);
    for (const y of [20, 22, 24]) r(C.steel, x + 12, y, 8, 1);
    if (i) r(C.line, x - 6, 17, 12, 1);
  });
  // Flaps of the hatches, up on the other side, over the walls
  for (const x of [0, BOOTH]) {
    r(C.shade, x - 1, eaves - 2, 5, 2);
    r(C.shade, x + BOOTH - 4, eaves - 2, 5, 2);
  }
  // Back door of the store
  r(C.line, 2 * BOOTH + 10, 27, 13, ground - 27);
  r(C.white, 2 * BOOTH + 11, 28, 11, ground - 28);
  r(C.shade, 2 * BOOTH + 20, 28, 2, ground - 28);
  r(C.steelDark, 2 * BOOTH + 12, 37, 1, 3);
  // Gas bottles, crates of empties and the bin
  for (const x of [4, 12]) {
    r(C.shadow, x, ground, 8, 2);
    r('#e88030', x, ground - 11, 7, 11);
    r('#f8a860', x + 1, ground - 11, 2, 10);
    r('#b05818', x + 5, ground - 11, 2, 11);
    r(C.steelDark, x + 2, ground - 14, 3, 3);
  }
  for (const [x, y, color, dark] of [[36, 8, '#c83c38', '#882428'], [37, 15, '#3870b0', '#244c80'], [48, 8, '#c8a040', '#907028']] as const) {
    r(dark, x, ground - y, 11, 7);
    r(color, x, ground - y, 11, 5);
    for (let k = 1; k < 10; k += 3) r('#386838', x + k, ground - y - 2, 2, 3);
  }
  r(C.shadow, 2 * BOOTH - 3, ground, 10, 2);
  r(C.bin, 2 * BOOTH - 2, ground - 12, 8, 12);
  r(C.bag, 2 * BOOTH - 2, ground - 8, 8, 3);
  r(C.binDark, 2 * BOOTH + 4, ground - 12, 2, 12);
  r(C.bin, 2 * BOOTH - 1, ground - 14, 6, 2);
  r(C.shadow, 0, ground, 3 * BOOTH, 2);
}

/** A table of the terrace with a chair on either side, in a single tile. */
export function drawTable(c: Ctx, b: Building, ox: number, oy: number) {
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };
  r(C.shadow, 1, 13, 14, 2);
  for (const [x, back] of [[0, 0], [12, 15]]) {
    r(C.chair, back, 3, 1, 11);
    r(C.chairLight, x, 8, 4, 2);
    r(C.chair, x, 10, 1, 4);
    r(C.chair, x + 3, 10, 1, 4);
  }
  r(C.steelDark, 7, 9, 2, 5);
  r(C.steelDark, 5, 13, 6, 1);
  r(C.line, 3, 3, 10, 7);
  r(C.white, 3, 3, 10, 5);
  r(C.shade, 3, 8, 10, 1);
  r(b.x % 2 ? C.coffee : C.juice, 5, 3, 2, 3);
  r(C.glass, 9, 4, 2, 3);
}
