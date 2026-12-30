/** The tall trees behind the beach, whose crowns reach out over the sand and give it shade. */
import type { Building } from '../core/map.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  line: '#4c4038', bark: '#94887c', barkLight: '#bcb4a4', barkDark: '#6c6058', moss: '#7c8c58',
  leafLine: '#1c5038', leafDark: '#2c7848', leaf: '#48a058', leafLight: '#74c468', gold: '#c0b850',
  grass: '#58a848', grassLight: '#a0e080',
};

/** Pixels of each tree. The trunk stands on the middle of the bottom edge of its tile. */
export const TALL_TREE = { width: 156, height: 176, foot: 78 };
/** Pixels of its shadow, which falls to the north like the real one; `foot` is where the trunk stands. */
export const TREE_SHADE = { width: 168, height: 226, foot: { x: 68, y: 216 } };

/** Clumps of leaves (centre, across from the trunk, and radius), from back to front. */
const CLUMPS = [
  [0, 26, 22], [-28, 38, 22], [30, 40, 23], [0, 50, 27], [-45, 62, 20], [46, 66, 19],
  [-22, 74, 23], [22, 78, 24], [0, 90, 17], [-40, 88, 14], [42, 94, 13],
] as const;

function noise(x: number, y: number): number {
  let h = Math.imul(x + 311, 374761393) ^ Math.imul(y + 977, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Radius of a clump in that direction: its edge is made of tufts. */
const ragged = (r: number, angle: number, seed: number) => r + Math.sin(angle * 7 + seed) * 1.4 + Math.sin(angle * 13 + seed * 3) * 0.9;

/** What lies on the ground, in its own tile: the foot of the trunk among the grass. */
export function drawTallTreeBase(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };
  r('#84d068', 0, 0, 16, 16);
  r('rgba(40,40,72,.22)', 1, 9, 14, 6);
  for (const [x, y] of [[0, 9], [2, 11], [13, 11], [15, 8]]) {
    r(C.grass, x, y, 1, 4);
    r(C.grassLight, x, y - 1, 1, 2);
  }
}

/** Draws trunk, branches and crown. `lean`: pixels the trunk drifts sideways on its way up. */
export function drawTallTree(c: Ctx, ox: number, oy: number, lean: number) {
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };
  const { height, foot } = TALL_TREE;
  const limb = (x0: number, y0: number, x1: number, y1: number, w0: number, w1: number) => {
    for (let y = y0; y >= y1; y--) {
      const up = (y0 - y) / (y0 - y1);
      const w = Math.round(w0 + (w1 - w0) * up);
      const x = Math.round(x0 + (x1 - x0) * up - w / 2);
      r(C.line, x - 1, y, w + 2, 1);
      r(C.bark, x, y, w, 1);
      r(C.barkLight, x, y, Math.max(1, Math.floor(w / 3)), 1);
      r(C.barkDark, x + w - Math.ceil(w / 4), y, Math.ceil(w / 4), 1);
    }
  };
  const fork = 116;
  const top = foot + lean;
  const bottom = height - 3;

  // The branches first: they come out of the trunk and get lost among the leaves
  limb(top - 1, fork + 6, top - 34, 66, 6, 3);
  limb(top + 1, fork + 6, top + 32, 64, 6, 3);
  limb(top, fork + 4, top + 4, 40, 8, 3);
  limb(foot, bottom, top, fork, 12, 9);
  r(C.line, foot - 9, bottom - 1, 18, 2);
  r(C.bark, foot - 8, bottom - 3, 16, 3);
  // Bark that peels off in patches, with some moss
  for (let y = fork; y < bottom - 4; y += 4) {
    const x = Math.round(top + (foot - top) * ((y - fork) / (bottom - fork)));
    const at = Math.floor(noise(y, lean) * 7) - 4;
    r(noise(y, 5) > 0.7 ? C.moss : noise(y, 9) > 0.5 ? C.barkLight : C.barkDark, x + at, y, 3, 2);
  }

  CLUMPS.forEach(([cx, cy, radius], i) => {
    const x0 = foot + cx + Math.round(lean * (1 - cy / 150));
    for (let dy = -radius - 3; dy <= radius + 3; dy++)
      for (let dx = -radius - 3; dx <= radius + 3; dx++) {
        const away = Math.hypot(dx, dy);
        const edge = ragged(radius, Math.atan2(dy, dx), i);
        if (away > edge) continue;
        // Lit from the north-west, in tufts two pixels wide
        const lit = (-dx * 0.6 - dy) / radius + (noise((x0 + dx) >> 1, (cy + dy) >> 1) - 0.5) * 0.7;
        const speck = noise((x0 + dx) >> 1, ((cy + dy) >> 1) + 500);
        r(away > edge - 1.5 && lit < 0.5 ? C.leafLine : speck > 0.985 ? C.gold : lit > 0.72 ? C.leafLight : lit > 0.05 ? C.leaf : lit > -0.75 ? C.leafDark : C.leafLine, x0 + dx, cy + dy, 1, 1);
      }
  });
}

/** Draws the shadow in a flat colour, with spots of sun that get through the leaves. */
export function drawTreeShade(c: Ctx, ox: number, oy: number) {
  const { x, y } = TREE_SHADE.foot;
  // Trunk, then the crown, drifting east and longer than it is
  for (let up = 0; up < 60; up++) c.fillRect(ox + x - 5 + Math.round(up / 4), oy + y - up, 10, 1);
  CLUMPS.forEach(([cx, cy, radius], i) => {
    const [sx, sy] = [x + cx + 14 + Math.round((110 - cy) / 6), Math.round(2 + cy * 1.55)];
    for (let dy = -radius - 3; dy <= radius + 3; dy++)
      for (let dx = -radius - 3; dx <= radius + 3; dx++) {
        if (Math.hypot(dx, dy) > ragged(radius, Math.atan2(dy, dx), i)) continue;
        if (noise((sx + dx) >> 2, (sy + dy) >> 1) > 0.94) continue;
        c.fillRect(ox + sx + dx, oy + sy + dy, 1, 1);
      }
  });
}
