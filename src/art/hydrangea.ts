/** Hydrangeas in flower behind a low railing, along the ramp from the beach to the church. 2×2 tiles. */
import type { Building } from '../core/map.ts';
import { hash } from '../core/route.ts';

const C = {
  dark: '#2c6838', leaf: '#489848', light: '#78c058', rail: '#8ca4b8', railDark: '#5c7488',
  flowers: [['#d87898', '#f0a8bc', '#a85070'], ['#c88cc0', '#e4b8dc', '#945c90'], ['#d89890', '#f0c4b8', '#a86860']],
  shadow: 'rgba(40,40,72,.25)',
};

export function drawHydrangea(c: CanvasRenderingContext2D, b: Building, ox: number, oy: number) {
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };
  r('#84d068', 0, 0, 32, 32);
  r(C.shadow, 1, 27, 31, 4);
  const clump = (cx: number, cy: number, radius: number) => {
    for (let y = -radius; y <= radius; y++) {
      const half = Math.round(Math.sqrt(radius * radius - y * y));
      r(C.dark, cx - half, cy + y, half * 2, 1);
      if (half > 2) r(C.leaf, cx - half + 1, cy + y - 1, half * 2 - 3, 1);
    }
  };
  for (const [x, y, radius] of [[8, 10, 8], [23, 9, 8], [15, 15, 10], [6, 20, 6], [26, 20, 6]]) clump(x, y, radius);
  for (let i = 0; i < 22; i++) r(C.light, 3 + Math.floor(hash(b.x + i, 1) * 26), 3 + Math.floor(hash(b.x + i, 2) * 21), 2, 1);
  // Round heads of flowers
  for (let i = 0; i < 11; i++) {
    const [x, y] = [1 + (i % 4) * 8 + Math.floor(hash(b.x + i, 5) * 3), 2 + Math.floor(i / 4) * 7 + Math.floor(hash(b.x + i, 6) * 3)];
    const [color, bright, deep] = C.flowers[Math.floor(hash(b.x + i, 7) * 3)];
    r(deep, x, y + 1, 6, 4);
    r(color, x + 1, y, 4, 5);
    r(color, x, y + 1, 6, 2);
    r(bright, x + 1, y, 2, 2);
    r(bright, x + 4, y + 2, 1, 1);
  }
  for (let x = 1; x < 32; x += 5) r(C.railDark, x, 24, 2, 7);
  r(C.railDark, 0, 24, 32, 2);
  r(C.rail, 0, 24, 32, 1);
}
