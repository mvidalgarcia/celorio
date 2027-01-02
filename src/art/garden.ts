/** What people have in their gardens: washing on the line, a barbecue, firewood, a kitchen garden, flowers, a trampoline. */
import type { Building } from '../core/map.ts';
import { hash } from '../core/route.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  shadow: 'rgba(40,40,72,.25)', steel: '#a4acb4', steelDark: '#6c747c', line: '#e8e8f0',
  clothes: ['#f8f8f8', '#5880c0', '#e05858', '#f0c850', '#78b878', '#e8a0b8', '#484868'],
  brick: '#b86848', brickDark: '#8c4830', brickLight: '#d08864', stone: '#c4bcac', soot: '#2c2428', ember: '#e87838',
  log: '#8c5c38', logLight: '#d8b080', logDark: '#5c3820', earth: '#8c6444', earthDark: '#6c4830', leaf: '#3c8c48', leafLight: '#78c060', cane: '#c8a868', tomato: '#e04830',
  flowers: ['#e04858', '#f088b0', '#f8c840', '#a070d0', '#f8f8f8'], rim: '#3868b0', rimLight: '#6898d8', mat: '#2c2c38', matLight: '#44444f',
};

const brush = (c: Ctx, ox: number, oy: number) => (color: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = color;
  c.fillRect(ox + x, oy + y, w, h);
};

/** 3×1 tiles. */
export function drawLaundry(c: Ctx, b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  r(C.shadow, 4, 13, 41, 2);
  for (const x of [3, 43]) {
    r(C.steelDark, x, 0, 2, 15);
    r(C.steel, x, 0, 1, 15);
  }
  r(C.line, 3, 1, 42, 1);
  for (let x = 7, k = 0; x < 38; k++) {
    const h = hash(b.id + k, 71);
    const color = C.clothes[Math.floor(hash(b.id + k, 72) * C.clothes.length)];
    const wide = h > 0.6 ? 10 : h > 0.3 ? 7 : 5;
    const long = wide === 10 ? 11 : wide === 7 ? 8 : 9;
    r(color, x, 2, wide, long);
    if (wide === 7) for (const u of [-1, 7]) r(color, x + u, 2, 1, 3); // sleeves
    if (wide === 5) r('#84d068', x + 2, 6, 1, 5); // trousers
    r(C.shadow, x + wide - 1, 2, 1, long);
    for (const u of [1, wide - 2]) r(C.logDark, x + u, 0, 1, 2);
    x += wide + 3;
  }
}

/** Of brick, with its chimney. 1 tile. */
export function drawBarbecue(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  r(C.shadow, 3, 13, 13, 2);
  r(C.brickDark, 1, 0, 13, 14);
  r(C.brick, 2, 0, 11, 13);
  r(C.brickLight, 4, 0, 7, 2);
  r(C.soot, 6, 0, 3, 1);
  for (const [x, y] of [[3, 3], [8, 3], [5, 12], [10, 12]]) r(C.brickLight, x, y, 3, 1);
  r(C.soot, 3, 5, 9, 4);
  r(C.ember, 4, 8, 7, 1);
  r(C.steel, 3, 7, 9, 1);
  r(C.stone, 1, 9, 13, 2);
}

/** Firewood under its sheet of metal. 2×1 tiles. */
export function drawLogs(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  r(C.shadow, 3, 13, 28, 2);
  r(C.logDark, 2, 3, 28, 11);
  for (let y = 4, row = 0; y < 13; y += 3, row++)
    for (let x = 3 + (row % 2); x < 28; x += 4) {
      r(C.log, x, y, 3, 3);
      r(C.logLight, x, y, 2, 2);
    }
  r(C.steelDark, 0, 1, 32, 3);
  r(C.steel, 0, 1, 32, 1);
}

/** Lettuces, and tomatoes on canes. 3×2 tiles. */
export function drawKitchenGarden(c: Ctx, b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  r(C.earthDark, 1, 1, 46, 30);
  r(C.earth, 2, 2, 44, 28);
  for (let y = 6; y < 30; y += 7) r(C.earthDark, 2, y, 44, 2);
  for (const [row, y] of [1, 8, 15, 22].entries())
    for (let x = 4; x < 42; x += 7) {
      if (hash(b.id * 3 + x, y) < 0.12) continue;
      if (row < 2) {
        r(C.cane, x + 2, y - 1, 1, 8);
        r(C.leaf, x, y, 5, 5);
        r(C.leafLight, x + 1, y, 2, 2);
        r(C.tomato, x + 3, y + 3, 1, 1);
        r(C.tomato, x, y + 2, 1, 1);
      } else {
        r(C.leaf, x, y + 1, 5, 4);
        r(C.leafLight, x + 1, y + 1, 3, 2);
      }
    }
}

/** 2×1 tiles. */
export function drawFlowerbed(c: Ctx, b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  r(C.shadow, 2, 13, 29, 2);
  r(C.stone, 1, 3, 30, 11);
  r(C.steelDark, 1, 13, 30, 1);
  r(C.earthDark, 3, 5, 26, 7);
  for (let k = 0; k < 9; k++) {
    const [x, y] = [3 + k * 3 - (k % 2), 3 + Math.floor(hash(b.id + k, 73) * 6)];
    r(C.leaf, x, y + 1, 3, 3);
    r(C.flowers[Math.floor(hash(b.id + k, 74) * 5)], x, y, 2, 2);
  }
}

/** 2×2 tiles. */
export function drawTrampoline(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  const oval = (color: string, cy: number, a: number, b: number) => {
    for (let y = -b; y < b; y++) {
      const half = Math.round(a * Math.sqrt(1 - ((y + 0.5) / b) ** 2));
      r(color, 16 - half, cy + y, half * 2, 1);
    }
  };
  oval(C.shadow, 21, 15, 9);
  for (const x of [5, 15, 25]) r(C.steelDark, x, 18, 2, 11);
  oval(C.rim, 15, 15, 11);
  oval(C.rimLight, 14, 14, 10);
  oval(C.mat, 15, 11, 8);
  oval(C.matLight, 14, 9, 5);
}
