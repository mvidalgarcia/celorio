/** Gate of the convent grounds, in their old wall, and the ring of stones around the tree of its square. */
import type { Building } from '../core/map.ts';
import { hash } from '../core/route.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  tile: '#c87850', tileLight: '#e09c70', tileDark: '#8c4c34', moss: '#7c8450',
  block: '#a8a094', blockLight: '#c0b8a8', blockDark: '#8c8478', seam: '#746c64', edge: '#d4ccbc',
  door: '#38343c', doorLight: '#504c54', doorDark: '#242028', iron: '#908c94', lock: '#c8a858',
  plate: '#2c2c34', letter: '#c8c4b8', soil: '#b87c48', soilDark: '#94603c', straw: '#dcb478',
  shadow: 'rgba(40,40,72,.25)', asphalt: '#a8a8b4', asphaltDark: '#8c8c9c', grass: '#84d068', grassDark: '#58a848', sky: '#a0e080',
};

const brush = (c: Ctx, ox: number, oy: number) => (color: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = color;
  c.fillRect(ox + x, oy + y, w, h);
};

/** The gate faces west, so it is seen from above: 2×4 tiles, and the leaves of its door when they open. */
export const PORTAL = { width: 32, height: 64, leaf: { width: 12, height: 26, x: -10, y: 13 } };

/** What is under the roof: the way through, which is paved. */
export function drawPortalFloor(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  r(C.seam, 0, 0, 32, 64);
  for (let y = 14; y < 38; y += 6) for (let x = 0; x < 32; x += 8) r(C.blockLight, x, y, 7, 5);
}

/** Its roof and, at the south end, its wall of smooth blocks. The door, closed, shows on the west side. */
export function drawPortalRoof(c: Ctx) {
  const r = brush(c, 0, 0);
  // Two slopes, with the ridge from north to south
  r(C.tileDark, 2, 0, 29, 48);
  for (let y = 0; y < 47; y += 5) {
    r(C.tileLight, 3, y, 13, 4);
    r(C.tile, 3, y + 2, 13, 2);
    r(C.tile, 18, y, 12, 4);
    r(C.tileDark, 9, y, 1, 4);
    r(C.tileDark, 24, y, 1, 4);
  }
  r(C.tileLight, 15, 0, 3, 47);
  r(C.tileDark, 18, 0, 1, 47);
  for (const [x, y] of [[5, 6], [20, 17], [7, 36], [25, 40]]) r(C.moss, x, y, 5, 2);
  // Jambs and door, in the thickness of the wall
  r(C.seam, 0, 6, 3, 40);
  r(C.edge, 0, 7, 3, 5);
  r(C.edge, 0, 40, 3, 5);
  r(C.doorDark, 0, 13, 3, 26);
  r(C.doorLight, 0, 13, 1, 26);
  r(C.iron, 0, 18, 3, 1);
  r(C.iron, 0, 33, 3, 1);
  r(C.lock, 0, 26, 2, 2);
  // South end
  r(C.tileDark, 1, 46, 30, 3);
  for (let y = 49, row = 0; y < 62; y += 6, row++)
    for (let x = 3 - (row % 2) * 6, i = 0; x < 29; x += 13, i++) {
      const [x0, x1] = [Math.max(3, x), Math.min(29, x + 12)];
      r(hash(i, row) > 0.5 ? C.blockLight : C.block, x0, y, x1 - x0, 5);
    }
  r(C.seam, 2, 49, 1, 13);
  r(C.seam, 29, 49, 1, 13);
  r(C.seam, 2, 61, 28, 1);
  r(C.shadow, 3, 49, 26, 3);
  r(C.shadow, 2, 62, 30, 2);
}

/** The two leaves, swung out towards the square, and the light that comes through. */
export function drawOpenDoor(c: Ctx) {
  const r = brush(c, 0, 0);
  const { width, height } = PORTAL.leaf;
  r(C.grass, width - 2, 3, 5, height - 6);
  r(C.sky, width - 2, 3, 5, 2);
  for (const y of [0, height - 3]) {
    r(C.doorDark, 0, y, width, 3);
    r(C.doorLight, 0, y, width, 1);
    r(C.iron, 3, y, 1, 3);
    r(C.iron, 9, y, 1, 3);
  }
  r(C.shadow, 0, 3, width, 2);
}

/** The same wall from north to south: what shows is its broad top, of rough stone, with moss and ivy. 1 tile wide. */
export function drawSideWall(c: Ctx, b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  const height = b.rows.length * 16;
  r(C.grass, 0, 0, 16, height);
  r(C.shadow, 13, 2, 3, height - 2);
  r(C.seam, 1, 0, 13, height);
  for (let y = 0, i = 0; y < height; y += 7, i++) {
    const cut = 4 + Math.floor(hash(i, b.y) * 5);
    const tall = Math.min(6, height - y);
    r([C.blockLight, C.edge, C.block][Math.floor(hash(i, 2) * 3)], 2, y, cut - 1, tall);
    r([C.block, C.blockLight, C.blockDark][Math.floor(hash(i, 4) * 3)], 2 + cut, y, 11 - cut, tall);
    if (hash(i, 6) > 0.5) r(C.moss, 2 + Math.floor(hash(i, 7) * 6), y + 2, 5, 2);
    if (hash(i, 8) > 0.72) {
      r('#2c7040', 0, y, 9, 7);
      r('#4c9c50', 1, y, 7, 5);
      r('#80c464', 2, y + 1, 3, 1);
    }
  }
  r(C.edge, 1, 0, 1, height);
}

/** Ring of loose stones around a tree, 3×3 tiles, full of dry needles. */
export function drawPlanter(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  const disc = (color: string, cy: number, rx: number, ry: number) => {
    for (let y = -ry; y <= ry; y++) {
      const half = Math.round(rx * Math.sqrt(1 - (y / (ry + 0.5)) ** 2));
      r(color, 24 - half, cy + y, half * 2, 1);
    }
  };
  disc(C.shadow, 27, 23, 18);
  disc(C.seam, 25, 23, 18);
  disc(C.blockDark, 24, 22, 17);
  disc(C.soilDark, 23, 17, 12);
  disc(C.soil, 24, 16, 11);
  for (let i = 0; i < 26; i++) {
    const [a, d] = [hash(i, 3) * 6.28, hash(i, 5)];
    r(i % 3 ? C.straw : C.soilDark, 24 + Math.round(Math.cos(a) * d * 14), 24 + Math.round(Math.sin(a) * d * 9), 2, 1);
  }
  // The stones, one by one
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283;
    const [x, y] = [24 + Math.round(Math.cos(a) * 19.5) - 3, 24 + Math.round(Math.sin(a) * 14.5) - 2];
    r(C.seam, x - 1, y - 1, 8, 7);
    r(hash(i, 9) > 0.5 ? C.edge : C.blockLight, x, y - 1, 6, 4);
    r(C.block, x, y + 3, 6, 2);
  }
}
