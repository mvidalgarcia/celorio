/** Ruined tower of the old landing place below the convent: no roof, pink cornerstones and a wide arch. */
import type { Building } from '../core/map.ts';

const C = {
  stone: '#a49c88', dark: '#7c7468', soot: '#645e58', light: '#c8c0a8', pink: '#c49888', pinkDark: '#9c7468', pale: '#d0c8b8',
  line: '#4c4440', hollow: '#2c2830', inside: '#5c5650', weed: '#68a050', weedDark: '#48803c', shadow: 'rgba(32,32,56,.3)',
};

/** Stable pseudo-random, to scatter the stones. */
const speck = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
};

export function drawKeep(c: CanvasRenderingContext2D, b: Building, ox: number, oy: number, tile: number) {
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };
  const width = b.rows[0].length * tile;
  const height = b.rows.length * tile;
  const middle = width / 2;
  /** Top of the front on each column: a worn gable. */
  const top = (x: number) => 36 + Math.round(Math.abs(x + 1 - middle) * 0.24) + Math.floor(speck(x >> 2) * 2.5);

  // Inside, open to the sky, and what is left of the other walls
  r(C.inside, 6, 10, width - 12, 50);
  r(C.shadow, 6, 10, 12, 50);
  for (let i = 0; i < 16; i++) {
    const [x, y] = [10 + Math.floor(speck(i) * (width - 24)), 14 + Math.floor(speck(i + 40) * 26)];
    r(i % 3 ? C.weedDark : C.stone, x, y, 4, 2);
    if (i % 3) r(C.weed, x + 1, y - 1, 2, 2);
  }
  for (let x = 0; x < width; x += 2) {
    const broken = 3 + Math.floor(speck(x + 7) * 5) + (x > width * 0.62 ? 6 : 0);
    r(C.line, x, broken, 2, 1);
    r(C.light, x, broken + 1, 2, 4);
    r(C.dark, x, broken + 5, 2, 6);
  }
  for (const x of [0, width - 7]) {
    r(C.line, x, 8, 7, 46);
    r(C.light, x + 1, 8, 5, 46);
    for (let y = 12; y < 52; y += 6) r(C.dark, x + 1, y, 5, 1);
  }

  // Front
  for (let x = 0; x < width; x += 2) {
    const y = top(x);
    r(C.line, x, y - 1, 2, 1);
    r(C.stone, x, y, 2, height - y);
    r(C.light, x, y, 2, 3);
  }
  // Blackened by the sea air halfway up
  for (let x = 8; x < width - 8; x += 2) {
    const from = 66 + Math.floor(speck(x + 90) * 8);
    r(C.dark, x, from, 2, 24 + Math.floor(speck(x + 30) * 8));
  }
  for (let i = 0; i < 150; i++) {
    const x = 8 + Math.floor(speck(i + 200) * (width - 20));
    const y = top(x) + 6 + Math.floor(speck(i + 500) * (height - top(x) - 12));
    r([C.soot, C.light, C.dark, C.pale][i % 4], x, y, 2 + (i % 3), 1);
  }
  // Cornerstones, long and short
  for (let y = top(0) + 2, i = 0; y < height - 2; y += 6, i++) {
    const long = i % 2 ? 11 : 7;
    const color = [C.pink, C.pale, C.pink, C.light][i % 4];
    for (const x of [0, width - long]) {
      r(color, x, y, long, 5);
      r(C.pinkDark, x, y + 5, long, 1);
    }
  }
  r(C.line, 0, top(0), 1, height - top(0));
  r(C.line, width - 1, top(0), 1, height - top(0));
  // Holes where the beams went, and a narrow window
  for (const [x, y] of [[20, 52], [middle - 2, 50], [width - 24, 53], [18, 66], [middle - 2, 65], [width - 24, 67], [18, 80], [width - 22, 81]]) {
    r(C.hollow, x, y, 4, 4);
    r(C.pale, x, y + 4, 4, 1);
  }
  r(C.pale, middle - 1, 77, 7, 12);
  r(C.hollow, middle + 1, 79, 3, 8);
  // Arch
  const half = 22;
  for (let x = -half - 4; x < half + 4; x += 2) {
    const y = 97 + Math.round((x + 1) ** 2 / 70);
    r((x + 40) % 8 < 4 ? C.pink : C.pale, middle + x, y, 2, 6);
    r(C.pinkDark, middle + x, y + 5, 2, 1);
    if (x >= -half && x < half) r(C.hollow, middle + x, y + 6, 2, height - y - 6);
  }
  for (const x of [middle - half - 5, middle + half])
    for (let y = 108, i = 0; y < height; y += 6, i++) {
      r(i % 2 ? C.pale : C.pink, x, y, 5, 5);
      r(C.pinkDark, x, y + 5, 5, 1);
    }
  for (let i = 0; i < 10; i++) r(C.inside, middle - 18 + Math.floor(speck(i + 70) * 34), height - 12 + Math.floor(speck(i + 80) * 8), 4, 2);
  // Weeds on top and at its foot
  for (const x of [14, 30, 52, 70, 83]) {
    r(C.weedDark, x, top(x) - 3, 1, 3);
    r(C.weed, x + 2, top(x + 2) - 2, 1, 2);
  }
  for (const x of [2, 12, width - 16, width - 7]) {
    r(C.weedDark, x, height - 4, 5, 4);
    r(C.weed, x + 1, height - 5, 2, 3);
  }
}
