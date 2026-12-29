/** The «hoguera» of the church square: a very long trunk raised for the village feast, with two flags at the top. */
import type { Building } from '../core/map.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  line: '#4c3c30', bark: '#8c7460', barkLight: '#b09880', barkDark: '#64503f', twig: '#5c4838',
  red: '#d42c30', redDark: '#a82028', yellow: '#f8c828', yellowDark: '#d8a018', blue: '#2c74c8', blueDark: '#205498',
  grass: '#58a848', grassLight: '#a0e080', earth: '#c0a478',
};

/** Pixels of each frame. The trunk stands on the middle of the bottom edge of its tile. */
export const HOGUERA = { width: 72, height: 212, foot: 32 };
export const HOGUERA_FRAMES = 8;

/** What lies on the ground, in its own tile: a tuft of grass around the hole. */
export function drawHogueraBase(c: Ctx, _b: Building, ox: number, oy: number) {
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };
  r(C.earth, 3, 9, 10, 6);
  r(C.earth, 5, 8, 6, 7);
  for (const [x, y] of [[1, 10], [4, 12], [10, 12], [13, 9]]) {
    r(C.grass, x, y, 1, 4);
    r(C.grassLight, x + 1, y - 1, 1, 4);
  }
}

/** Draws the trunk and the flags, waving a little further on in each frame. */
export function drawHoguera(c: Ctx, ox: number, oy: number, frame: number) {
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };
  const { height, foot } = HOGUERA;
  const bottom = height - 3;
  const crown = 44; // where the trunk ends and the flagpole begins

  // Trunk: not quite straight, and ever thinner
  for (let y = crown; y < bottom; y++) {
    const up = (bottom - y) / (bottom - crown);
    const w = Math.round(8 - up * 5);
    const x = foot - Math.floor(w / 2) + Math.round(Math.sin(up * 7) * up * 1.5);
    r(C.line, x - 1, y, w + 2, 1);
    r(C.bark, x, y, w, 1);
    r(C.barkLight, x, y, Math.max(1, Math.floor(w / 3)), 1);
    r(C.barkDark, x + w - 1, y, 1, 1);
    if (y % 23 === 0) r(C.line, x + 1, y, w - 1, 1); // knots
  }
  // Twigs left at the tip
  for (const [x, y, w, h] of [[-3, 43, 1, 6], [3, 40, 1, 8], [-2, 40, 1, 4], [2, 48, 3, 1], [-4, 52, 3, 1]]) r(C.twig, foot + x, y, w, h);
  r(C.line, foot, 1, 2, crown);

  const length = 30;
  const flag = (top: number, tall: number, colour: (x: number, y: number) => string) => {
    for (let x = 0; x < length; x++) {
      const wave = Math.sin(x / 4.5 - (frame / HOGUERA_FRAMES) * Math.PI * 2) * Math.min(1, x / 10) * 2;
      for (let y = 0; y < tall; y++) r(colour(x, y), foot + 2 + x, top + y + Math.round(wave + x / 8), 1, 1);
    }
  };
  const shaded = (x: number) => Math.cos(x / 4.5 - (frame / HOGUERA_FRAMES) * Math.PI * 2) < -0.5;
  flag(2, 18, (x, y) => (y < 5 || y >= 13 ? (shaded(x) ? C.redDark : C.red) : shaded(x) ? C.yellowDark : C.yellow));
  // Asturias: the Victory Cross on blue, with the alpha and the omega hanging from its arms
  flag(20, 18, (x, y) => {
    const [dx, dy] = [Math.abs(x - 14), y - 7];
    const upright = dx <= 1 && y >= 2 && y <= 15;
    const arm = Math.abs(dy) <= 1 && dx <= 7;
    const flared = (dx <= 2 && (y === 2 || y === 15)) || (dx === 7 && Math.abs(dy) <= 2);
    const letter = dx >= 4 && dx <= 6 && dy >= 3 && dy <= 5 && !(dx === 5 && dy === 5);
    return upright || arm || flared || letter ? C.yellow : shaded(x) ? C.blueDark : C.blue;
  });
}
