/** Sports court by the car parks: blue, with football and basketball markings, and a reddish running lane around it. */
import type { Building, Court } from '../core/map.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  lane: '#a86454', laneLine: '#dcb4a4', court: '#6c94dc', key: '#486cb4', line: '#f4f8ff',
  post: '#f8f8f8', postShade: '#a8b0c0', net: 'rgba(240,244,255,.6)', shadow: 'rgba(40,40,72,.25)',
  board: '#f8f8f8', frame: '#404860', hoop: '#e87030',
};
/** Tiles of running lane on each side. */
const MARGIN = 2;

/** Draws the whole court with its top-left corner at (ox, oy). */
export function drawCourt(c: Ctx, { wide, high }: Court, ox: number, oy: number, tile: number) {
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };
  const box = (color: string, x: number, y: number, w: number, h: number) => {
    r(color, x, y, w, 2);
    r(color, x, y + h - 2, w, 2);
    r(color, x, y, 2, h);
    r(color, x + w - 2, y, 2, h);
  };
  /** Outline of a circle, or of the half of it that lies above (-1) or below (1) its centre. */
  const ring = (cx: number, cy: number, radius: number, half = 0) => {
    for (let y = -radius; y < radius; y++)
      for (let x = -radius; x < radius; x++) {
        const away = Math.hypot(x + 0.5, y + 0.5);
        if (away <= radius && away > radius - 2 && (y + 0.5) * half >= 0) r(C.line, cx + x, cy + y, 1, 1);
      }
  };

  const [w, h] = [wide * tile, high * tile];
  r(C.lane, 0, 0, w, h);
  for (const inset of [3, 12, 21]) box(C.laneLine, inset, inset, w - inset * 2, h - inset * 2);
  const m = MARGIN * tile;
  const [left, right, top, bottom, middle] = [m, w - m, m, h - m, w / 2];
  r(C.court, left, top, right - left, bottom - top);

  // Basketball keys, then the goal areas in front of them
  for (const [y, down] of [[top, 1], [bottom, -1]]) {
    for (let i = 0; i < 58; i++) {
      const reach = 28 - Math.floor(i / 6);
      r(C.key, middle - reach, down > 0 ? y + i : y - i - 1, reach * 2, 1);
    }
    ring(middle, y + down * 58, 18, down);
    r(C.line, middle - 18, y + down * 58 - 1, 36, 2);
    ring(middle, y, 76, down);
  }
  box(C.line, left, top, right - left, bottom - top);
  r(C.line, left, h / 2 - 1, right - left, 2);
  ring(middle, h / 2, 30);
}

/** Goal with a basketball hoop over it, 3×2 tiles. The south one is seen from behind. */
function drawGoal(c: Ctx, ox: number, oy: number, behind: boolean) {
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };
  r(C.shadow, 4, 28, 42, 3);
  for (let x = 6; x < 43; x += 4) r(C.net, x, 14, 1, 15);
  for (let y = 16; y < 29; y += 4) r(C.net, 5, y, 38, 1);
  r(C.post, 3, 12, 42, 3);
  r(C.postShade, 3, 15, 42, 1);
  for (const x of [3, 42]) {
    r(C.post, x, 12, 3, 18);
    r(C.postShade, x + 2, 15, 1, 15);
  }
  // Backboard and hoop
  r(C.frame, 14, 0, 20, 12);
  r(behind ? C.postShade : C.board, 15, 1, 18, 10);
  if (behind) {
    r(C.frame, 23, 1, 2, 12);
    return;
  }
  r(C.hoop, 20, 4, 8, 1);
  r(C.hoop, 20, 4, 1, 5);
  r(C.hoop, 27, 4, 1, 5);
  r(C.hoop, 19, 10, 10, 2);
  for (const x of [20, 23, 26]) r(C.net, x, 12, 1, 5);
}
export const drawNorthGoal = (c: Ctx, _b: Building, ox: number, oy: number) => drawGoal(c, ox, oy, false);
export const drawSouthGoal = (c: Ctx, _b: Building, ox: number, oy: number) => drawGoal(c, ox, oy, true);
