/** The mouth of the street to El Bosque: its planted islet with the lamp and the no entry sign, and the recycling containers. */
import type { Building } from '../core/map.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  kerb: '#c8c4bc', kerbDark: '#8c8880', soil: '#8c7c5c', leaf: '#8ca830', leafLight: '#c4d048', leafDark: '#5c7824',
  steel: '#8c9498', steelDark: '#606870', head: '#e8ecec', red: '#d02830', white: '#f8f8f4', line: '#28242c',
  green: '#54b070', greenLight: '#80d098', greenDark: '#347c4c', blue: '#405478', blueLight: '#5c74a0', blueDark: '#283450',
  yellow: '#e8b838', yellowLight: '#f8d868', yellowDark: '#a87c20', shadow: 'rgba(40,40,72,.25)',
};

const brush = (c: Ctx, ox: number, oy: number) => (color: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = color;
  c.fillRect(ox + x, oy + y, w, h);
};

/** 3×3 tiles: a rounded triangle with a low kerb, narrow to the north, full of clipped shrubs. */
export function drawIslet(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  const half = (y: number) => {
    const wide = 7 + Math.round((y / 47) * 15);
    const end = Math.min(y, 47 - y);
    return end < 6 ? wide - (6 - end) : wide;
  };
  for (let y = 0; y < 48; y++) r(C.shadow, 24 - half(y) + 2, y + 2, half(y) * 2, 1);
  for (let y = 0; y < 48; y++) {
    const w = half(y);
    r(y > 43 ? C.kerbDark : C.kerb, 24 - w, y, w * 2, 1);
    if (y > 2 && y < 43) r(C.soil, 24 - w + 3, y, w * 2 - 6, 1);
  }
  const shrub = (cx: number, cy: number, radius: number) => {
    const disc = (color: string, x: number, y: number, n: number) => {
      for (let dy = -n; dy < n; dy++) {
        const h = Math.round(Math.sqrt(n * n - (dy + 0.5) ** 2));
        r(color, x - h, y + dy, h * 2, 1);
      }
    };
    disc(C.leafDark, cx, cy + 1, radius);
    disc(C.leaf, cx, cy, radius - 1);
    disc(C.leafLight, cx - 2, cy - 2, radius - 4);
  };
  for (const [x, y, n] of [[24, 10, 7], [20, 20, 8], [29, 22, 8], [15, 33, 8], [33, 34, 8], [24, 30, 8], [23, 38, 8]]) shrub(x, y, n);
}

/** Pixels of the lamp with two arms; `foot` is the middle of its base. */
export const TWIN = { width: 44, height: 76, foot: 22 };

export function drawTwinLamp(c: Ctx) {
  const r = brush(c, 0, 0);
  r(C.steelDark, 21, 12, 3, 64);
  r(C.steel, 21, 12, 1, 64);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 16; i++) r(C.steel, 22 + side * i, 12 - Math.round(Math.sqrt(i) * 2), 2, 2);
    r(C.steelDark, 22 + side * 17 - 4, 2, 10, 4);
    r(C.head, 22 + side * 17 - 3, 5, 8, 2);
  }
  // No entry
  for (let y = -10; y < 10; y++) {
    const half = Math.round(Math.sqrt(100 - (y + 0.5) ** 2));
    r(C.white, 22 - half, 40 + y, half * 2, 1);
    if (y > -10 && y < 9) r(C.red, 23 - half, 40 + y, half * 2 - 2, 1);
  }
  r(C.white, 16, 38, 12, 4);
}

/** 3×2 tiles, from west to east as in the street: glass igloo, paper container and yellow one for packaging. */
export function drawRecycling(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = brush(c, ox, oy);
  r(C.shadow, 1, 27, 47, 4);
  const igloo = (x: number, w: number, top: number, body: string, light: string, dark: string) => {
    for (let y = top; y < 29; y++) {
      const cut = Math.max(0, Math.round(6 - Math.sqrt((y - top) * 7)));
      r(dark, x + cut, y, w - cut * 2, 1);
      r(body, x + cut + 1, y, w - cut * 2 - 3, 1);
      r(light, x + cut + 2, y, 2, 1);
    }
    r(C.line, x + w / 2 - 3, top + 6, 6, 5);
  };
  igloo(0, 18, 4, C.green, C.greenLight, C.greenDark);
  r(C.blueDark, 19, 10, 13, 19);
  r(C.blue, 20, 11, 10, 17);
  r(C.blueLight, 19, 9, 13, 3);
  r(C.line, 22, 15, 7, 2);
  igloo(33, 15, 9, C.yellow, C.yellowLight, C.yellowDark);
}
