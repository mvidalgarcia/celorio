/** Garden walls of El Bosque: a stone base with a white concrete lattice on top, between whitewashed pillars. */
import { hash } from '../core/route.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  white: '#fcfcf4', shade: '#c8c4b8', hole: '#74906c', stone: '#a89c8c', stoneLight: '#c8bca8', stoneDark: '#7c7064',
  iron: '#504038', ironLight: '#806858', shadow: 'rgba(40,40,72,.22)',
};
/** Which sides continue with more wall. */
export type Joins = { up: boolean; down: boolean; left: boolean; right: boolean; gateLeft: boolean; gateRight: boolean };

export function drawGardenWall(c: Ctx, x: number, y: number, ox: number, oy: number, tile: number, joins: Joins) {
  const r = (color: string, dx: number, dy: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + dx, oy + dy, w, h);
  };
  // Seen along its length, only the coping shows
  const strip = (from: number, to: number) => {
    r(C.shadow, 11, from, 2, to - from);
    r(C.shade, 5, from, 6, to - from);
    r(C.white, 5, from, 5, to - from);
    for (let i = from + 2; i < to - 1; i += 4) r(C.hole, 7, i, 1, 2);
  };
  if (joins.up) strip(0, 6);
  if (joins.down) strip(6, tile);
  if (joins.left || joins.right) {
    const from = joins.left ? 0 : 5;
    const to = joins.right ? tile : 11;
    r(C.shadow, from, 15, to - from, 1);
    r(C.white, from, 2, to - from, 7);
    for (let i = 1; i < tile; i += 4) {
      if (i < from || i + 3 > to) continue;
      r(C.hole, i, 4, 2, 1);
      r(C.hole, i + 2, 6, 2, 1);
    }
    r(C.shade, from, 8, to - from, 1);
    r(C.stone, from, 9, to - from, 6);
    for (let i = 0; i < 3; i++) {
      const dx = (i * 6 + x * 5) % 13;
      if (dx < from || dx + 3 > to) continue;
      r(i % 2 ? C.stoneDark : C.stoneLight, dx, 10 + ((i + x) % 2) * 2, 3, 2);
    }
    r(C.stoneDark, from, 14, to - from, 1);
  }
  // Hinges of a gate beside it
  for (const [gate, dx] of [[joins.gateLeft, 0], [joins.gateRight, 11]] as const) {
    if (!gate) continue;
    r('#c0b4a0', dx, 9, 5, 7);
    for (const y of [3, 12]) {
      r(C.iron, dx, y, 5, 2);
      r(C.ironLight, dx, y, 5, 1);
    }
    r(C.iron, dx + 2, 3, 1, 11);
  }
  // Pillars at the ends and corners, and now and then along the way
  const straight = (joins.left && joins.right && !joins.up && !joins.down) || (joins.up && joins.down && !joins.left && !joins.right);
  if (straight && (joins.left ? x : y) % 5) return;
  r(C.shadow, 12, 4, 2, 12);
  r(C.white, 4, 1, 8, 14);
  r(C.shade, 10, 3, 2, 12);
  r(C.shade, 4, 14, 8, 1);
  r(C.white, 3, 0, 10, 2);
  r(C.shade, 3, 2, 10, 1);
}

/** Iron gate for the car, as wide as its tile. */
export function drawGate(c: Ctx, ox: number, oy: number, tile: number, first: boolean) {
  const r = (color: string, dx: number, dy: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + dx, oy + dy, w, h);
  };
  r('#c0b4a0', 0, 9, tile, 7);
  r(C.shadow, 0, 14, tile, 2);
  for (let i = 1; i < tile; i += 3) r(C.iron, i, 3, 1, 11);
  for (const y of [3, 12]) {
    r(C.iron, 0, y, tile, 2);
    r(C.ironLight, 0, y, tile, 1);
  }
  r(C.iron, first ? tile - 1 : 0, 2, 1, 13); // where the two leaves meet
}

/** East stretch of Llagu de Mesto: a low wall of grey concrete, a tall thick hedge on top, and grey stone pillars at the gates. */
export function drawHedgeWall(c: Ctx, x: number, y: number, ox: number, oy: number, tile: number, left: boolean, right: boolean) {
  const r = (color: string, dx: number, dy: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + dx, oy + dy, w, h);
  };
  r(C.shadow, 0, 15, tile, 1);
  r('#a4a4a0', 0, 9, tile, 6);
  r('#c8c8c4', 0, 9, tile, 1);
  r('#808080', 0, 14, tile, 1);
  r('#2c6438', 0, -3, tile, 12);
  for (let i = 0; i < 16; i++) r(i % 3 ? '#3c8444' : '#60a854', Math.floor(hash(x * 5 + i, y) * 14), -4 + Math.floor(hash(x, y * 5 + i) * 11), 2, 2);
  for (const [open, at] of [[!left, 0], [!right, 10]] as const) {
    if (!open) continue;
    r('#b4b4b4', at, -1, 6, 16);
    r('#8c8c90', at + 4, -1, 2, 16);
    r('#dcdcdc', at, -3, 6, 2);
    r('#808084', at, 5, 6, 1);
    // The iron gate, open, folded against the pillar
    r('#50505c', at ? 14 : 0, 3, 2, 12);
  }
}

/** The same wall running north to south: one long strip of hedge with the coping of the wall on the street side. */
export function drawHedgeWallDown(c: Ctx, x: number, y: number, ox: number, oy: number, tile: number, up: boolean, down: boolean, east: boolean) {
  // Drawn for a street on the east, and mirrored for one on the west
  const r = (color: string, dx: number, dy: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + (east ? dx : tile - dx - w), oy + dy, w, h);
  };
  const from = up ? 0 : 2;
  const long = tile - from;
  r(C.shadow, 14, from, 2, long);
  r('#a4a4a0', 10, from, 4, long);
  r('#c8c8c4', 10, from, 3, long);
  r('#808080', 13, from, 1, long);
  r('#2c6438', 1, from, 10, long);
  for (let i = 0; i < 12; i++) r(i % 3 ? '#3c8444' : '#60a854', 1 + Math.floor(hash(x * 5 + i, y) * 8), from + Math.floor(hash(x, y * 5 + i) * (long - 1)), 2, 2);
  if (up && down && y % 8) return;
  const at = !up ? 0 : !down ? 8 : 4;
  r(C.shadow, 14, at + 2, 2, 8);
  r('#b4b4b4', 8, at, 7, 8);
  r('#dcdcdc', 8, at, 7, 3);
  r('#808084', 8, at + 7, 7, 1);
}

/** Stone wall of Llagu de Mesto: brown stones under a concrete cap, and pillars with a white globe. */
export function drawStoneWall(c: Ctx, x: number, y: number, ox: number, oy: number, tile: number, left: boolean, right: boolean) {
  const r = (color: string, dx: number, dy: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + dx, oy + dy, w, h);
  };
  r(C.shadow, 0, 15, tile, 1);
  r('#7c6450', 0, 5, tile, 10);
  for (let v = 0; v < 3; v++)
    for (let u = 0; u < 3; u++) {
      const from = Math.max(0, u * 6 - (v % 2) * 3);
      const tone = Math.floor(hash(x * 3 + u, y * 3 + v) * 4);
      r(['#b09474', '#9c8060', '#c4a888', '#a88c78'][tone], from, 5 + v * 3 + 1, Math.min(tile, u * 6 - (v % 2) * 3 + 5) - from, 2);
    }
  r('#dcd8cc', 0, 2, tile, 3);
  r('#b0aca0', 0, 5, tile, 1);
  if (left && right && x % 6) return;
  // At an opening the pillar stands right at its edge
  const at = !left ? 0 : !right ? 8 : 4;
  r(C.shadow, at + 8, 6, 2, 10);
  r('#c8b498', at, 1, 8, 14);
  r('#a08c74', at + 6, 1, 2, 14);
  r('#a08c74', at, 7, 8, 1);
  r('#e4e0d4', at - (at ? 1 : 0), 0, 9, 2);
  r('#b8bcc8', at + 1, -5, 6, 6);
  r('#fcfcfc', at + 1, -5, 5, 5);
  r('#ffffff', at + 2, -6, 3, 1);
}
