/** Inside the church of San Salvador: painted vault, golden altarpiece, side altars, pulpit and rows of benches. */
import { PLANS } from '../core/interiors.ts';
import { CROWD, drawCharacter, type Look } from './character.ts';

type Ctx = CanvasRenderingContext2D;

export const DARK = '#16121c';
const C = {
  wall: '#f4eee0', wallShade: '#d8cfbc', wallDark: '#b8ac98', stone: '#b4a890', stoneLight: '#d0c4aa', stoneDark: '#8c806c', seam: '#746a58',
  vault: '#f0e4c8', paint: '#8c6840', paintDark: '#6c4c2c', floor: '#c4b8a4', floorLight: '#d4c8b4', floorDark: '#a89c88', light: 'rgba(255,248,214,.34)',
  gold: '#e0a838', goldLight: '#f8dc80', goldDark: '#a06c1c', glow: '#f8e4a8', wood: '#7c4c2c', woodLight: '#a06c40', woodDark: '#4c2c1c', line: '#2c1c18',
  red: '#b83038', redDark: '#7c2028', carpet: '#a83440', blue: '#3c64a8', skin: '#f0c49c', white: '#fcfaf2', shade: '#d4d0c8', flame: '#fff0a0', leaf: '#4c8c48',
  shadow: 'rgba(32,24,40,.3)',
};
const TILE = 16;

export function drawChurchInside(c: Ctx) {
  const plan = PLANS.church;
  const [wide, high] = [plan[0].length * TILE, plan.length * TILE];
  const middle = wide / 2;
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  };
  r(DARK, 0, 0, wide, high);

  // Floor of slabs, with the light of the round windows on it
  const nave = 11 * TILE;
  for (let y = nave; y < high - TILE; y += 8)
    for (let x = TILE, i = (y / 8) % 2 ? -8 : 0; x + i < wide - TILE; i += 16) {
      const from = Math.max(TILE, x + i);
      const to = Math.min(wide - TILE, x + i + 16);
      r((x + i + y * 3) % 5 === 0 ? C.floorLight : C.floor, from, y, to - from, 8);
      r(C.floorDark, from, y + 7, to - from, 1);
      r(C.floorDark, to - 1, y, 1, 8);
    }

  // End wall of the nave: what is under the vault, pixel by pixel
  const radius = middle - 2;
  const spring = radius + 2;
  const arch = { half: 56, spring: 100 };
  for (let y = 0; y < nave; y++)
    for (let x = 0; x < wide; x++) {
      const dx = x + 0.5 - middle;
      const away = y < spring ? Math.hypot(dx, y - spring) : Math.abs(dx);
      if (away > radius) continue;
      const inArch = Math.abs(dx) < arch.half && (y > arch.spring || Math.hypot(dx, (y - arch.spring) * 0.92) < arch.half);
      let color: string;
      if (away > radius - 3) color = C.stoneDark;
      else if (y < spring && away > 74) {
        // Vault, in perspective: ribs of stone every so often and the brown drawing between them
        const depth = (away - 74) / (radius - 77);
        const angle = Math.atan2(spring - y, dx);
        const turn = ((angle / Math.PI) * 10 + 10) % 1;
        const band = (depth * 2) % 1;
        if (band < 0.13) color = band < 0.03 ? C.stoneDark : C.stoneLight;
        else {
          const diamond = Math.abs(turn - 0.5) * 2 + Math.abs((band - 0.56) / 0.44);
          const ring = diamond < 0.3 || (diamond > 0.52 && diamond < 0.74) || (diamond > 0.95 && diamond < 1.15) || diamond > 1.5;
          color = ring ? (depth > 0.5 ? C.paint : C.paintDark) : C.vault;
        }
      } else if (inArch) color = y < 46 + Math.abs(dx) * 0.3 ? C.goldLight : C.glow;
      else {
        const edge = Math.abs(dx) < arch.half + 7 && (y > arch.spring || Math.hypot(dx, (y - arch.spring) * 0.92) < arch.half + 7);
        if (edge) color = (y > arch.spring ? y % 12 === 0 : Math.floor((Math.atan2(y - arch.spring, dx) * 60) / 11) % 2) ? C.stoneDark : C.stoneLight;
        else if (y > nave - 26) color = y % 7 === 0 || (x + Math.floor(y / 7) * 5) % 12 === 0 ? C.seam : (x * 3 + y) % 11 < 4 ? C.stone : C.stoneLight;
        else color = Math.abs(dx) > radius - 8 ? C.wallShade : C.wall;
      }
      r(color, x, y, 1, 1);
    }
  // Ribs of the chancel, above the altarpiece
  for (let k = -3; k <= 3; k++) for (let i = 0; i < 20; i++) r(C.gold, middle + (k * 16 * (20 - i)) / 20, 42 + (20 - i) * 0.1 + i * 0.25 + Math.abs(k) * 3, 1, 1);

  altarpiece(r, middle);

  // Chancel: floor, carpet, altar and steps
  for (let y = 96; y < nave; y += 8)
    for (let x = 80; x < 192; x += 16) {
      r((x / 16 + y / 8) % 2 ? C.floorLight : C.floor, x, y, 16, 8);
      r(C.floorDark, x, y + 7, 16, 1);
    }
  r(C.shadow, 80, 96, 112, 5);
  for (const y of [144, 160]) {
    r(C.stoneLight, 80, y, 112, 12);
    r(C.stoneDark, 80, y + 12, 112, 4);
  }
  r(C.carpet, middle - 14, 96, 28, 80);
  for (const x of [middle - 14, middle + 12]) r(C.gold, x, 96, 2, 80);
  for (const y of [156, 172]) r(C.redDark, middle - 14, y, 28, 4);
  const priest: Look = { name: '', badge: '', skin: C.skin, skinDark: '#c89468', hair: '#a8a8a8', hairLight: '#d0d0d0', short: true, shirt: C.white, trousers: C.white, skirt: true, stripe: '#489058' };
  drawCharacter(c, middle - 8, 92, 'down', 0, priest);
  r(C.shadow, 110, 126, 52, 4);
  r(C.white, 110, 108, 52, 8);
  r(C.shade, 110, 116, 52, 11);
  for (let x = 112; x < 162; x += 6) r(C.white, x, 117, 2, 9);
  r(C.gold, middle - 4, 117, 8, 8);
  r(C.red, middle - 2, 119, 4, 4);
  for (const x of [113, 120, 150, 157]) candle(r, x, 99);
  r(C.red, middle + 9, 109, 7, 4);
  for (const x of [84, 178]) bouquet(r, x, 128);

  // Side walls, seen from above, with their stone plinth
  for (const x of [0, wide - TILE]) {
    r(C.wallDark, x, nave, TILE, high - nave);
    r(C.wall, x + 2, nave, TILE - 4, high - nave);
    r(C.stoneDark, x ? x : TILE - 2, nave, 2, high - nave);
    for (let y = nave + 40; y < high - 40; y += 72) {
      r(C.stoneLight, x, y, TILE, 14); // pilaster
      r(C.stoneDark, x, y + 14, TILE, 2);
    }
  }
  r(C.shadow, TILE, nave, 5, high - nave - TILE);
  sideAltar(c, 16, C.blue);
  sideAltar(c, wide - 64, C.red);
  pulpit(r, 64);

  // Patches of light across the nave
  c.fillStyle = C.light;
  for (let i = 0; i < 4; i++)
    for (let dy = -9; dy < 9; dy++) {
      const half = Math.round(Math.sqrt(81 - dy * dy) * 1.7);
      c.fillRect(44 + i * 46 - half + dy, 222 + i * 58 + dy, half * 2, 1);
    }

  plan.forEach((row, y) => {
    for (const x of [3, 9]) if (row[x] === 'b') bench(c, x * TILE, y * TILE, 5 * TILE);
  });

  confessional(r, 1 * TILE, (high / TILE - 2) * TILE);
  // Holy water font
  const [fx, fy] = [14 * TILE, (high / TILE - 2) * TILE];
  r(C.shadow, fx + 1, fy + 13, 14, 3);
  r(C.stoneDark, fx + 6, fy + 5, 4, 9);
  r(C.stone, fx + 4, fy + 12, 8, 3);
  r(C.stoneDark, fx + 1, fy - 1, 14, 7);
  r(C.stoneLight, fx + 2, fy - 2, 12, 6);
  r('#78b8d8', fx + 3, fy - 1, 10, 3);

  // Near wall, and the light that comes in by the door
  const end = high - TILE;
  r(C.wallDark, 0, end, wide, TILE);
  r(C.wall, 2, end + 2, wide - 4, TILE - 4);
  r(C.floorLight, middle - 8, end, 16, TILE);
  r('#fff8d8', middle - 8, end + 8, 16, 8);
  for (const x of [middle - 12, middle + 8]) {
    r(C.woodDark, x, end - 2, 4, TILE + 2);
    r(C.woodLight, x + 1, end - 1, 1, TILE);
  }
  for (let i = 0; i < 14; i++) {
    c.fillStyle = `rgba(255,248,214,${0.3 - i * 0.02})`;
    c.fillRect(middle - 8 - i, end - 2 - i * 2, 16 + i * 2, 2);
  }
}

type Rect = (color: string, x: number, y: number, w: number, h: number) => void;

function candle(r: Rect, x: number, y: number) {
  r(C.goldDark, x - 1, y + 9, 4, 1);
  r(C.white, x, y + 2, 2, 7);
  r(C.flame, x, y, 2, 2);
}

function bouquet(r: Rect, x: number, y: number) {
  r(C.shadow, x - 1, y + 13, 11, 3);
  r(C.stoneDark, x + 1, y + 7, 7, 8);
  r(C.stoneLight, x + 2, y + 7, 3, 7);
  for (let i = 0; i < 9; i++) r([C.white, C.leaf, '#f0a0b0'][i % 3], x + (i * 5) % 9, y + ((i * 3) % 7), 3, 3);
}

/** Main altarpiece: three bays between golden columns, with the Saviour in the middle. */
function altarpiece(r: Rect, middle: number) {
  const [x, y] = [middle - 42, 48];
  r(C.goldDark, x, y + 8, 84, 40);
  r(C.gold, x + 1, y + 9, 82, 38);
  r(C.goldDark, x - 2, y + 7, 88, 3);
  r(C.goldLight, x - 2, y + 6, 88, 1);
  for (let i = 0; i < 12; i++) r(i % 4 ? C.gold : C.goldLight, middle - 24 + i * 1.6, y + 5 - i, 48 - i * 3.2, 1);
  r(C.goldLight, middle - 2, y - 11, 4, 5);
  r(C.goldLight, middle - 4, y - 9, 8, 1);
  // Niches
  for (const [nx, w, robe] of [[x + 8, 16, C.blue], [middle - 12, 24, C.red], [x + 60, 16, C.leaf]] as const) {
    r(C.redDark, nx, y + 13, w, 27);
    r(C.goldLight, nx, y + 12, w, 1);
    const at = nx + w / 2;
    r(C.skin, at - 2, y + 17, 4, 4);
    r(C.woodDark, at - 2, y + 16, 4, 1);
    r(robe, at - 4, y + 21, 8, 15);
    r(C.white, at - 1, y + 21, 2, 15);
    r(C.goldLight, at - 5, y + 36, 10, 2);
    if (w > 20) {
      for (const [hx, hy, hw, hh] of [[-5, 13, 10, 1], [-6, 14, 1, 7], [5, 14, 1, 7]]) r(C.goldLight, at + hx, y + hy, hw, hh);
      r(C.skin, at - 7, y + 22, 3, 3);
      r(C.skin, at + 4, y + 22, 3, 3);
    }
  }
  for (const cx of [x + 2, x + 25, x + 55, x + 78]) {
    r(C.goldDark, cx, y + 11, 5, 32);
    r(C.goldLight, cx + 1, y + 11, 2, 32);
    for (let k = 0; k < 32; k += 5) r(C.gold, cx, y + 12 + k, 5, 1);
  }
  r(C.goldDark, x, y + 43, 84, 5);
  r(C.white, middle - 5, y + 40, 10, 7); // tabernacle
  r(C.gold, middle - 4, y + 41, 8, 6);
  for (const cx of [middle - 11, middle + 9]) candle(r, cx, y + 35);
}

/** Dark carved altar against the end of the nave, with its table and lace cloth. */
function sideAltar(c: Ctx, x0: number, robe: string) {
  const r: Rect = (color, x, y, w, h) => {
    c.fillStyle = color;
    c.fillRect(x0 + x, y, w, h);
  };
  for (let i = 0; i < 9; i++) r(i % 3 ? C.wood : C.goldDark, 12 + i, 112 - i * 1.5, 24 - i * 2, 2);
  r(C.goldLight, 22, 94, 4, 5);
  r(C.goldLight, 21, 96, 6, 1);
  r(C.woodDark, 4, 113, 40, 64);
  r(C.wood, 5, 114, 38, 62);
  r(C.goldDark, 2, 113, 44, 3);
  r(C.goldLight, 2, 112, 44, 1);
  r(C.line, 14, 121, 20, 42);
  for (let i = 0; i < 6; i++) r(C.line, 14 + i, 121 - i * 0.8, 20 - i * 2, 2);
  r('#48304c', 15, 123, 18, 39);
  for (const x of [7, 37]) {
    r(C.goldDark, x, 118, 5, 46);
    for (let k = 0; k < 46; k += 6) {
      r(C.gold, x + 1, 118 + k, 3, 3);
      r(C.goldLight, x + 1, 118 + k, 1, 2);
    }
  }
  r(C.goldLight, 19, 125, 10, 1);
  r(C.skin, 21, 129, 6, 6);
  r(C.woodDark, 21, 127, 6, 2);
  r(robe, 18, 135, 12, 24);
  r(C.white, 22, 135, 4, 24);
  r(C.gold, 17, 158, 14, 3);
  // Table
  r(C.shadow, 0, 190, 48, 4);
  r(C.white, 1, 172, 46, 7);
  r(C.red, 1, 179, 46, 13);
  for (let k = 0; k < 46; k += 4) {
    r(C.white, 1 + k, 179, 3, 3);
    r(C.white, 2 + k, 182, 1, 1);
  }
  for (const x of [5, 41]) candle(r, x, 163);
  bouquet(r, 11, 165);
}

function pulpit(r: Rect, x: number) {
  // Sounding board, hanging over it
  for (let i = 0; i < 10; i++) r(i % 3 === 2 ? C.woodLight : C.wood, x + 7 - i * 0.8, 120 + i, 2 + i * 1.6, 1);
  r(C.woodDark, x - 2, 130, 20, 3);
  r(C.goldDark, x + 7, 116, 2, 4);
  r(C.woodDark, x + 1, 133, 14, 22);
  r(C.shadow, x, 189, 18, 4);
  r(C.woodDark, x + 5, 176, 6, 15);
  r(C.woodLight, x + 6, 176, 2, 14);
  r(C.woodDark, x - 2, 152, 20, 25);
  r(C.wood, x - 1, 154, 18, 21);
  r(C.woodLight, x - 2, 151, 20, 2);
  for (const k of [0, 6, 12]) {
    r(C.woodDark, x + k, 157, 5, 14);
    r(C.goldDark, x + k + 1, 159, 3, 10);
  }
}

/** Bench seen from behind, with whoever is sitting on it. */
function bench(c: Ctx, x: number, y: number, wide: number) {
  const r: Rect = (color, rx, ry, w, h) => {
    c.fillStyle = color;
    c.fillRect(rx, ry, w, h);
  };
  r(C.shadow, x + 1, y + 13, wide, 4);
  r(C.woodDark, x, y, wide, 5); // kneeler and seat, beyond the back
  r(C.wood, x + 1, y + 1, wide - 2, 2);
  for (let i = 0; i < 5; i++) {
    const n = (x * 7 + y * 13 + i * 29) % 97;
    if (n < 14) drawCharacter(c, x + i * 16, y - 7, 'up', 0, CROWD[n % CROWD.length]);
  }
  r(C.woodDark, x, y + 4, wide, 11);
  r(C.wood, x + 1, y + 6, wide - 2, 7);
  r(C.woodLight, x, y + 4, wide, 2);
  for (let k = 15; k < wide - 2; k += 16) r(C.woodDark, x + k, y + 6, 1, 7);
  for (const k of [0, wide - 3]) {
    r(C.woodDark, x + k, y + 2, 3, 14);
    r(C.woodLight, x + k, y + 2, 3, 1);
  }
}

function confessional(r: Rect, x: number, y: number) {
  r(C.shadow, x + 2, y + 14, 32, 3);
  r(C.woodDark, x, y - 22, 32, 37);
  r(C.wood, x + 1, y - 20, 30, 34);
  r(C.woodLight, x - 1, y - 23, 34, 3);
  r(C.woodDark, x + 9, y - 17, 14, 31);
  r(C.redDark, x + 10, y - 16, 12, 22);
  for (let k = 0; k < 12; k += 3) r(C.red, x + 10 + k, y - 16, 2, 22);
  r(C.woodLight, x + 10, y + 6, 12, 7);
  for (const k of [3, 25]) {
    r(C.woodDark, x + k, y - 12, 4, 10);
    for (let i = 0; i < 10; i += 2) r(C.woodLight, x + k, y - 12 + i, 4, 1);
  }
  r(C.goldLight, x + 15, y - 27, 2, 5);
  r(C.goldLight, x + 14, y - 26, 4, 1);
}

export const LAMP = { width: 56, height: 74 };
/** Chandelier that hangs over the nave. */
export function drawLamp(c: Ctx) {
  const r: Rect = (color, x, y, w, h) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  r(C.goldDark, 27, 0, 2, 40);
  for (let y = 2; y < 40; y += 4) r(C.goldLight, 27, y, 1, 2);
  r(C.goldDark, 24, 38, 8, 20);
  r(C.goldLight, 25, 39, 2, 18);
  for (let x = 4; x < 52; x++) {
    const y = 50 + Math.round(Math.sqrt(Math.max(0, 1 - ((x - 28) / 24) ** 2)) * 9);
    r(C.goldDark, x, y, 1, 3);
    r(C.goldLight, x, y, 1, 1);
  }
  for (const [x, y] of [[4, 46], [14, 53], [27, 56], [40, 53], [50, 46]]) {
    r(C.white, x, y - 4, 3, 7);
    r(C.flame, x, y - 8, 3, 4);
    r('#ffb848', x + 1, y - 5, 1, 1);
  }
}
