/** Old stone house with no roof left: bare walls, empty windows patched with brick, ivy and brambles. */
import type { Building } from '../core/map.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  seam: '#645c50', stone: '#a49884', stoneLight: '#c0b49c', stoneDark: '#847868', stoneWarm: '#b08c6c',
  quoin: '#bcb4a4', quoinShade: '#948c80', top: '#d0c4ac', stain: 'rgba(52,48,44,.28)',
  brick: '#c06840', brickLight: '#d88858', brickDark: '#944828', tile: '#b06444',
  hollow: '#2c2828', hollowLight: '#443c38', inner: '#6c6050', innerDark: '#544a40', floor: '#4c443c', rubble: '#887c6c',
  wood: '#8c6444', woodLight: '#b08860', woodDark: '#5c3c28', grey: '#988c7c', greyDark: '#6c6054',
  leaf: '#489048', leafLight: '#7cbc54', leafDark: '#2c6838', straw: '#ccb868', shadow: 'rgba(40,40,72,.3)',
};

/** Draws the ruin with its top-left corner at (ox, oy). Designed for 11×9 tiles, over grass: the last row is the overgrown garden. */
export function drawRuin(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };
  /** Always the same scatter for the same spot. */
  const chance = (x: number, y: number) => ((x * 73 + y * 151 + x * y * 7) % 101) / 101;
  /** Irregular rubble masonry. */
  const masonry = (x0: number, y0: number, w: number, h: number, colors: string[]) => {
    r(C.seam, x0, y0, w, h);
    for (let y = 0, row = 0; y < h; y += 4, row++)
      for (let x = -Math.floor(chance(row, y0) * 5); x < w; ) {
        const wide = 4 + Math.floor(chance(x0 + x + 13, y0 + y) * 5);
        const from = Math.max(0, x);
        const shown = Math.min(w, x + wide) - from;
        if (shown > 0) r(colors[Math.floor(chance(x0 + x + 5, y0 + y + 2) * colors.length)], x0 + from, y0 + y, shown, Math.min(3, h - y));
        x += wide + 1;
      }
  };
  const clump = (cx: number, cy: number, rx: number, ry: number) => {
    for (let y = -ry; y <= ry; y += 2)
      for (let x = -rx; x <= rx; x += 2) {
        if ((x / rx) ** 2 + (y / ry) ** 2 > 0.65 + chance(cx + x + 40, cy + y) * 0.45) continue;
        const n = chance(cx + x + 45, cy + y + 3) + (x / rx + y / ry) / 5;
        r(n < 0.28 ? C.leafLight : n > 0.68 ? C.leafDark : C.leaf, cx + x, cy + y, 2, 2);
      }
  };

  const [left, right] = [8, 168];
  const width = right - left;
  const [eaves, ground] = [48, 128];

  // Inside, seen from above: the back wall, what is left of the floors, and fallen beams
  r(C.floor, left, 6, width, eaves - 6);
  masonry(left + 6, 8, width - 12, 14, [C.inner, C.innerDark, C.inner]);
  for (const x of [34, 82, 128]) r(C.hollow, x, 11, 12, 9);
  for (let i = 0; i < 46; i++) {
    const [x, y] = [left + 8 + Math.floor(chance(i, 17) * (width - 20)), 24 + Math.floor(chance(i + 9, 31) * 20)];
    r(i % 3 ? C.rubble : C.tile, x, y, 3, 2);
  }
  for (const [x, y, w] of [[16, 27, 58], [88, 25, 46], [104, 35, 52], [22, 38, 40]]) {
    r(C.shadow, x, y + 3, w, 2);
    r(C.woodDark, x, y, w, 3);
    r(C.wood, x, y, w, 2);
  }
  for (const x of [50, 116]) {
    r(C.woodDark, x, 12, 4, 35);
    r(C.wood, x, 12, 2, 35);
  }
  r(C.wood, 78, 20, 3, 14);
  clump(140, 40, 14, 7);
  clump(30, 42, 10, 5);

  // Tops of the back and side walls, crumbling
  for (let x = left; x < right; x += 4) {
    const drop = Math.floor(chance((x * x) % 97, 3) * 4);
    r(C.seam, x, 2 + drop, 4, 7);
    r(chance(x, 8) > 0.3 ? C.top : C.stone, x, 2 + drop, 3, 5);
  }
  for (const x of [left, right - 7])
    for (let y = 6; y < eaves + 2; y += 4) {
      r(C.seam, x, y, 7, 4);
      r(chance(x, y) > 0.35 ? C.top : C.stone, x, y, 6, 3);
    }

  // Front, two floors high
  masonry(left, eaves, width, ground - eaves, [C.stone, C.stoneLight, C.stoneDark, C.stone, C.stoneWarm, C.stoneLight]);
  for (const [x, y, w, h] of [[24, 60, 18, 40], [66, 54, 10, 52], [104, 72, 14, 44], [138, 58, 8, 50]]) r(C.stain, x, y, w, h);
  // Dressed stones on both corners
  for (let y = eaves + 2, i = 0; y < ground; y += 8, i++)
    for (const side of [left, right]) {
      const w = i % 2 ? 9 : 14;
      const x = side === left ? left : right - w;
      r(C.quoin, x, y, w, 7);
      r(C.quoinShade, x, y + 6, w, 1);
    }
  // A few eaves tiles still hold on to the edge; the rest is broken
  for (let x = left - 2; x < right + 2; x += 5) {
    const n = chance(x + 2, 6);
    if (n < 0.28) {
      r(C.seam, x, eaves - 3, 5, 4);
      r(C.top, x, eaves - 3, 4, 3);
      continue;
    }
    r(C.woodDark, x, eaves + 1, 5, 2);
    r(n > 0.7 ? C.brickLight : C.tile, x, eaves - 3, 4, 4);
    r(C.brickDark, x + 4, eaves - 3, 1, 4);
  }

  const bricks = (x: number, y: number, w: number, h: number) => {
    r(C.brickDark, x, y, w, h);
    for (let dy = 0; dy < h; dy += 3)
      for (let dx = dy % 2 ? -3 : 0; dx < w; dx += 6) {
        const from = Math.max(0, dx);
        r(chance(x + dx + 4, y + dy) > 0.5 ? C.brick : C.brickLight, x + from, y + dy, Math.min(w, dx + 5) - from, Math.min(2, h - dy));
      }
  };
  type State = 'frame' | 'open' | 'broken' | 'bars';
  const opening = (x: number, y: number, state: State, patch: number) => {
    r(C.woodDark, x - 2, y - 3, 20, 3);
    r(C.quoin, x - 1, y, 18, 17);
    r(C.hollow, x, y, 16, 17);
    r(C.hollowLight, x + 9, y + 9, 7, 8);
    if (state === 'frame') {
      for (const dx of [0, 7, 14]) r(C.woodLight, x + dx, y, 2, 17);
      for (const dy of [0, 8, 15]) r(C.woodLight, x, y + dy, 16, 2);
    } else if (state === 'broken') {
      r(C.wood, x, y, 2, 17);
      for (let i = 0; i < 14; i++) r(C.grey, x + 1 + i, y + 3 + Math.floor(i * 0.7), 2, 2);
    } else if (state === 'bars') for (let dx = 2; dx < 16; dx += 4) r(C.greyDark, x + dx, y, 1, 17);
    if (patch) bricks(x - 2, y + 17, 20, patch);
  };
  opening(34, 61, 'open', 0);
  opening(66, 61, 'broken', 10);
  opening(98, 61, 'open', 11);
  opening(130, 61, 'frame', 10);
  opening(34, 97, 'broken', 0);
  opening(66, 97, 'open', 0);
  opening(130, 97, 'frame', 0);
  bricks(96, 55, 20, 3);
  // Doorway, boarded up
  r(C.woodDark, 95, 93, 22, 3);
  r(C.quoin, 96, 96, 20, 32);
  r(C.hollow, 98, 96, 16, 32);
  for (const [y, lean] of [[101, 0], [109, 2], [117, -1]]) {
    r(C.greyDark, 95, y + lean + 4, 22, 1);
    r(C.grey, 95, y + lean, 22, 4);
  }

  // Ivy has taken the end away from the road
  clump(12, 72, 12, 20);
  clump(14, 104, 15, 24);
  clump(20, 56, 10, 8);

  // Overgrown garden, with a crooked wooden gate
  r(C.shadow, left, ground, width + 4, 3);
  for (let x = 0; x < 176; x += 3) {
    const n = chance(x + 7, 5);
    if (x > 96 && x < 112) continue;
    r(n > 0.6 ? C.straw : C.leafLight, x, ground + 5 - Math.floor(n * 8), 1, 8);
    r(C.leaf, x + 1, ground + 4 - Math.floor(n * 5), 1, 9);
  }
  for (const [x, y, rx, ry] of [[10, 133, 11, 9], [40, 135, 16, 7], [74, 136, 16, 6], [150, 135, 12, 7], [168, 132, 8, 9]]) clump(x, y, rx, ry);
  for (const [x, top] of [[112, 121], [138, 118]]) {
    r(C.woodDark, x, top, 5, 143 - top);
    r(C.grey, x, top, 3, 143 - top);
  }
  for (const y of [127, 137]) r(C.grey, 117, y, 21, 2);
  for (let i = 0; i < 21; i++) r(C.greyDark, 117 + i, 137 - Math.floor(i / 2), 1, 2);
  clump(126, 141, 12, 4);
}
