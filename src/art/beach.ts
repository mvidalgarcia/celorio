/** People on the beach: towels, parasols and bathers. */
import { CROWD, drawCharacter, type Look } from './character.ts';

type Ctx = CanvasRenderingContext2D;
export const SPOT = { width: 48, height: 44 };
export const SPOTS = 15;
export const BATHER = { width: 16, height: 14 };
export const BATHERS = 4;

const CLOTHS = [['#e05868', '#f8f0e8'], ['#3888c8', '#f0e070'], ['#48a878', '#f8f8f0'], ['#e89838', '#f8e8c8'], ['#8868b8', '#e8d8f0']];
const LINE = '#302838';

/** Bare skin and a swimsuit. */
const swimmer = (i: number): Look => ({ ...CROWD[(i * 3 + 1) % CROWD.length], beret: undefined, stripe: undefined, ...(i % 2 ? { shirt: CROWD[(i * 3 + 1) % CROWD.length].skin } : {}), trousers: CLOTHS[i % CLOTHS.length][0] });

/** One group on the sand, with a towel or two and, most of them, a parasol. */
export function drawSpot(c: Ctx, ox: number, oy: number, n: number) {
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };
  const towel = (x: number, y: number, i: number) => {
    const [a, b] = CLOTHS[i % CLOTHS.length];
    r('rgba(96,72,32,.25)', x + 1, y + 1, 14, 24);
    r(a, x, y, 14, 24);
    for (let s = 3; s < 24; s += 7) r(b, x, y + s, 14, 2);
    r(b, x, y, 14, 1);
    r(b, x, y + 23, 14, 1);
  };
  /** Lying down, seen from above. */
  const lying = (x: number, y: number, i: number) => {
    const look = swimmer(i);
    r(LINE, x + 3, y, 8, 7);
    r(look.hair, x + 4, y + 1, 6, 5);
    if (i % 3) {
      r(look.skin, x + 4, y + 3, 6, 3); // face up, with sunglasses
      r(LINE, x + 4, y + 4, 6, 1);
    }
    r(LINE, x + 2, y + 7, 10, 9);
    r(look.skin, x + 3, y + 7, 8, 8);
    if (!(i % 2)) r(look.trousers, x + 4, y + 8, 6, 2);
    r(look.trousers, x + 3, y + 13, 8, 3);
    for (const leg of [3, 8]) {
      r(LINE, x + leg - 1, y + 16, 5, 6);
      r(look.skin, x + leg, y + 16, 3, 5);
    }
  };
  if (n % 4 !== 3) {
    towel(6, 16, n);
    lying(6, 17, n);
  }
  if (n % 2) {
    towel(26, 17, n + 2);
    if (n % 4 === 1) lying(26, 18, n + 3);
    else drawCharacter(c, ox + 25, oy + 15, 'down', 0, swimmer(n + 2));
  } else {
    // Bag and bucket
    r(CLOTHS[(n + 1) % 5][0], 28, 33, 8, 6);
    r(LINE, 30, 31, 4, 2);
    r('#e84848', 38, 35, 5, 5);
    r('#f8d848', 37, 34, 7, 1);
  }
  if (n % 3 === 2) return;
  // Parasol, stuck behind the towels
  const [a, b] = CLOTHS[(n + 3) % CLOTHS.length];
  r('rgba(96,72,32,.25)', 16, 20, 24, 8);
  r('#f0ece0', 23, 12, 2, 20);
  for (let y = 0; y < 12; y++) {
    const half = Math.round(Math.sqrt(1 - ((11 - y) / 12) ** 2) * 15);
    for (let x = -half; x < half; x++) r(Math.floor(((x + half) / (half * 2)) * 6) % 2 ? a : b, 24 + x, y + 2, 1, 1);
    r(LINE, 24 - half - 1, y + 2, 1, 1);
    r(LINE, 24 + half, y + 2, 1, 1);
  }
  r(LINE, 20, 1, 8, 1);
  r(LINE, 9, 14, 30, 1);
}

/** Someone in the sea, with the water up to the chest. */
export function drawBather(c: Ctx, ox: number, oy: number, n: number) {
  c.save();
  c.beginPath();
  c.rect(ox, oy, BATHER.width, 12);
  c.clip();
  drawCharacter(c, ox, oy - 1, n % 2 ? 'left' : 'down', 0, swimmer(n + 1));
  c.restore();
  c.fillStyle = '#d8f0ff';
  c.fillRect(ox + 1, oy + 12, 14, 1);
  c.fillStyle = '#90c8f0';
  c.fillRect(ox + 3, oy + 13, 10, 1);
}
