/** The old wall across from the beach: high, of rough stone, and covered in moss and lichen. */
import type { Building } from '../core/map.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  seam: '#565248', stones: ['#8c8678', '#a09a8c', '#7c766a', '#948c7c', '#868478'],
  top: ['#b4ae9e', '#c4beb0', '#a8a294', '#bcb4a2'], topSeam: '#8c8678',
  moss: '#6c7440', mossDark: '#525c34', lichen: '#d0ccc0', leaf: '#4c9c50', leafLight: '#80c464', leafDark: '#2c7040',
  edge: '#e0dace', shadow: 'rgba(40,40,72,.25)',
};

function noise(x: number, y: number): number {
  let h = Math.imul(x + 311, 374761393) ^ Math.imul(y + 977, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** A stretch of wall, 3 tiles high: its broad top and, below, its face. The pattern goes on from one stretch to the next. */
export function drawRampart(c: Ctx, b: Building, ox: number, oy: number, tile: number) {
  const width = b.rows[0].length * tile;
  const from = b.x * tile;
  /** In pixels of the whole map, cut to this stretch. */
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    const x0 = Math.max(0, x - from);
    const x1 = Math.min(width, x - from + w);
    if (x1 <= x0) return;
    c.fillStyle = color;
    c.fillRect(ox + x0, oy + y, x1 - x0, h);
  };
  const course = (y: number, h: number, long: number, seam: string, colors: string[]) => {
    r(seam, from, y, width, h);
    const at = (n: number) => n * long + Math.floor(noise(n, y) * long * 0.6);
    for (let i = Math.floor(from / long) - 1; i * long < from + width; i++)
      r(colors[Math.floor(noise(i, y + 7) * colors.length)], at(i), y, at(i + 1) - at(i) - 1, h - 1);
  };

  course(2, 5, 13, C.topSeam, C.top);
  course(7, 6, 11, C.topSeam, C.top);
  r(C.edge, from, 13, width, 1);
  r(C.topSeam, from, 14, width, 1);
  for (const [i, y] of [15, 20, 26, 30, 35, 41].entries()) course(y, [5, 6, 4][i % 3], 9 + (i % 3) * 2, C.seam, C.stones);
  r(C.shadow, from, 15, width, 3);
  r(C.shadow, from, 45, width, 3);

  // Damp stains, lichen, and plants that take root on top
  for (let i = Math.floor(from / 8) - 3; i * 8 < from + width; i++) {
    const x = i * 8;
    if (noise(i, 1) > 0.45) r(noise(i, 2) > 0.5 ? C.moss : C.mossDark, x, 14, 5 + Math.floor(noise(i, 3) * 9), 2 + Math.floor(noise(i, 4) * 4));
    if (noise(i, 5) > 0.5) {
      const y = 20 + Math.floor(noise(i, 6) * 18);
      r(C.mossDark, x + 1, y, 6, 3);
      r(C.moss, x, y + 1, 5, 3);
    }
    if (noise(i, 8) > 0.55) {
      const y = 18 + Math.floor(noise(i, 9) * 22);
      r(C.lichen, x + 3, y, 3, 2);
      r(C.lichen, x + 2, y + 1, 2, 2);
    }
    if (noise(i, 10) > 0.6) r(C.moss, x + 2, 4 + Math.floor(noise(i, 11) * 6), 6, 2);
    if (noise(i, 12) > 0.8) {
      const long = 5 + Math.floor(noise(i, 13) * 10);
      r(C.leafDark, x, 9, 13, 5);
      r(C.leafDark, x + 2, 13, 4, long);
      r(C.leafDark, x + 8, 13, 3, long - 3);
      r(C.leaf, x + 1, 9, 10, 3);
      r(C.leaf, x + 2, 12, 3, long - 2);
      r(C.leafLight, x + 3, 9, 4, 1);
      r(C.leafLight, x + 8, 10, 2, 1);
    }
  }
  // Buttresses
  const every = 11 * tile;
  for (let x = Math.floor(from / every) * every; x < from + width; x += every) {
    r(C.seam, x, 12, 18, 35);
    r(C.edge, x + 1, 12, 16, 2);
    for (let y = 15, i = 0; y < 46; y += 5, i++) {
      const cut = i % 2 ? 6 : 10;
      r(C.stones[i % 3], x + 1, y, cut - 1, 4);
      r(C.top[i % 3], x + 1 + cut, y, 16 - cut, 4);
    }
    r(C.moss, x + 2, 14, 7, 3);
    r(C.shadow, x + 18, 16, 3, 30);
  }
}
