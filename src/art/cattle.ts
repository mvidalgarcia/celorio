/** Cows and sheep of the meadows, seen from the side and looking left. */
type Ctx = CanvasRenderingContext2D;
type Rect = (color: string, x: number, y: number, w: number, h: number) => void;

/** Standing, grazing, and two steps. */
export const POSES = ['stand', 'graze', 'walk-0', 'walk-1'] as const;
export type Pose = (typeof POSES)[number];
export const COW = { width: 34, height: 25 };
export const SHEEP = { width: 22, height: 17 };

const LINE = '#302838';
/** The red one of the mountains of Asturias, and the black and white dairy one. */
export const HIDES = [
  { coat: '#b86838', light: '#d48c54', dark: '#8c4824', patch: '#c87c48', legs: '#8c4824', muzzle: '#ecdcc8' },
  { coat: '#f4f0e8', light: '#ffffff', dark: '#ccc4bc', patch: '#383440', legs: '#e0d8d0', muzzle: '#f0b8b0' },
];

const brush = (c: Ctx, ox: number, oy: number): Rect => (color, x, y, w, h) => {
  c.fillStyle = color;
  c.fillRect(ox + x, oy + y, w, h);
};

const legs = (r: Rect, color: string, at: number[], y: number, high: number, pose: Pose) =>
  at.forEach((x, i) => {
    const step = pose === 'walk-0' ? (i % 2 ? 1 : -1) : pose === 'walk-1' ? (i % 2 ? -1 : 1) : 0;
    r(LINE, x + step - 1, y, 4, high);
    r(color, x + step, y, 2, high - 1);
  });

export function drawCow(c: Ctx, ox: number, oy: number, pose: Pose, hide: (typeof HIDES)[number]) {
  const r = brush(c, ox, oy);
  r('rgba(32,32,64,.26)', 7, 22, 24, 3);
  legs(r, hide.legs, [11, 15, 25, 29], 15, 9, pose);
  // Body
  r(LINE, 9, 5, 23, 12);
  r(LINE, 10, 4, 21, 14);
  r(hide.coat, 10, 5, 21, 11);
  r(hide.light, 11, 5, 19, 2);
  r(hide.dark, 11, 14, 19, 2);
  for (const [x, y, w, h] of [[13, 6, 5, 5], [14, 5, 6, 3], [23, 7, 6, 6], [25, 6, 5, 3]]) r(hide.patch, x, y, w, h);
  r('#f0b8b0', 23, 16, 5, 2); // udder
  // Tail
  r(LINE, 31, 6, 2, 10);
  r(hide.dark, 31, 15, 2, 3);
  // Head, up or down in the grass
  const [hx, hy] = pose === 'graze' ? [2, 12] : [1, 1];
  if (pose === 'graze') {
    r(LINE, 5, 7, 7, 9);
    r(hide.coat, 6, 8, 6, 7);
  } else {
    r(LINE, 6, 4, 6, 8);
    r(hide.coat, 7, 5, 5, 6);
  }
  r(LINE, hx, hy + 1, 9, 8);
  r(hide.patch, hx + 2, hy + 2, 6, 6);
  r(hide.muzzle, hx + 1, hy + 4, 3, 4);
  r(LINE, hx + 1, hy + 5, 1, 1);
  r(LINE, hx + 4, hy + 3, 1, 2);
  r('#ece4d0', hx + 4, hy - 1, 1, 2); // horns
  r('#ece4d0', hx + 7, hy - 1, 1, 2);
  r(hide.dark, hx + 8, hy + 2, 3, 2); // ear
  // Cowbell
  if (pose !== 'graze') r('#e0b040', 8, 11, 3, 3);
  else r('#e0b040', 9, 15, 3, 3);
}

export function drawSheep(c: Ctx, ox: number, oy: number, pose: Pose) {
  const r = brush(c, ox, oy);
  r('rgba(32,32,64,.26)', 5, 14, 15, 3);
  legs(r, '#585058', [8, 11, 16, 18], 10, 6, pose);
  r(LINE, 6, 2, 14, 10);
  r(LINE, 5, 3, 16, 8);
  r('#ece6d8', 6, 3, 14, 8);
  r('#fcf8ee', 7, 3, 11, 3);
  r('#d0c8b8', 7, 9, 12, 2);
  for (const [x, y] of [[9, 6], [13, 5], [16, 7], [11, 8]]) r('#d0c8b8', x, y, 2, 1);
  const [hx, hy] = pose === 'graze' ? [2, 8] : [1, 2];
  r(LINE, hx, hy, 6, 6);
  r('#685c60', hx + 1, hy + 1, 4, 4);
  r('#ece6d8', hx + 3, hy, 3, 2);
  r('#fcf8ee', hx + 2, hy + 2, 1, 1);
  r('#484048', hx + 5, hy + 2, 2, 1);
}
