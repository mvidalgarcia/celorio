/** Toxic fumes of the pumping station: green puffs that leave the round grille, swell and fade on the breeze. */
type Ctx = CanvasRenderingContext2D;

const C = { edge: '#4c7c20', body: '#7cb428', light: '#a8dc40', shine: '#dcf888' };

export const PUFFS = 16;
/** Radius in pixels of each size of puff, from leaving the grille to vanishing. */
export const PUFF_SIZES = [3, 4, 5, 6, 7, 8, 10, 12];
const LIFE = 4800;

/** Draws a puff of that radius centred on (cx, cy). */
export function drawPuff(c: Ctx, radius: number, cx: number, cy: number) {
  const disc = (color: string, x: number, y: number, r: number) => {
    c.fillStyle = color;
    for (let dy = -r; dy < r; dy++) {
      const half = Math.round(Math.sqrt(r * r - (dy + 0.5) ** 2));
      c.fillRect(cx + x - half, cy + y + dy, half * 2, 1);
    }
  };
  const n = (v: number) => Math.round(v * radius);
  disc(C.edge, 0, 0, radius);
  disc(C.body, 0, -1, radius - 1);
  disc(C.light, -n(0.2), -n(0.25), Math.max(1, n(0.55)));
  disc(C.shine, -n(0.35), -n(0.45), Math.max(1, n(0.2)));
}

/** Where puff `i` is at that time, in pixels from the grille, how big and how solid. */
export function puffAt(i: number, time: number): { x: number; y: number; size: number; alpha: number } {
  const clock = time / LIFE + i / PUFFS;
  const age = clock % 1;
  // Each time it leaves again it takes a slightly different way.
  const seed = Math.sin((Math.floor(clock) * PUFFS + i) * 12.9898) * 43758.5453;
  const whim = (seed - Math.floor(seed)) * 2 - 1;
  return {
    x: Math.round(whim * (7 + age * 16) + age * age * 34 + Math.sin(age * 9 + i) * 3),
    y: Math.round(-age * (84 - Math.abs(whim) * 24)),
    size: Math.min(PUFF_SIZES.length - 1, Math.floor(age * PUFF_SIZES.length * 1.3)),
    alpha: 0.8 * Math.min(1, age * 8) * Math.min(1, (1 - age) * 1.8),
  };
}
