/** A stretch of wave one tile wide, rolling towards the viewer. */
export const WAVE_HEIGHT = 20;
/** Out at sea, and breaking near the shore. */
export const WAVE_STAGES = 2;
/** Left end, middle and right end. */
export const WAVE_PARTS = 3;
/** Consecutive tiles, so that the foam does not repeat in every one. */
export const WAVE_VARIANTS = 4;
export const WAVE_FRAMES = 4;

const WIDTH = 16;
/** Height of the foam along the crest, two pixels at a time; it repeats every `WAVE_VARIANTS` tiles. */
const FOAM = [1, 2, 3, 3, 2, 1, 2, 2, 3, 4, 3, 2, 1, 1, 2, 3, 2, 1, 1, 2, 3, 3, 4, 3, 2, 2, 1, 2, 3, 2, 2, 1];

/** Glints on the face, unevenly spread. */
const GLINTS = new Set([1, 6, 8, 13, 19, 21, 28]);

export function drawWave(c: CanvasRenderingContext2D, ox: number, oy: number, stage: number, part: number, variant: number, frame: number) {
  for (let x = 0; x < WIDTH; x += 2) {
    const r = (color: string, y: number, h: number) => {
      if (h <= 0) return;
      c.fillStyle = color;
      c.fillRect(ox + x, oy + y, 2, h);
    };
    // The ends taper off
    const edge = part === 0 ? x : part === 2 ? WIDTH - 2 - x : WIDTH;
    const sunk = Math.max(0, 5 - Math.floor(edge / 2));
    const at = variant * (WIDTH / 2) + x / 2;
    const foam = FOAM[(at + frame * 3) % FOAM.length];
    const top = 3 + sunk;
    const bottom = 17 - sunk;
    // Water drawn up behind, the face and the shadow at its foot
    if (at % 11 < 6) r('#88c0f4', top - 2, 1);
    r('#a8d8f8', top, 3);
    r('#68acec', top + 3, bottom - top - 3);
    r('#3c7ccc', top + 7, bottom - top - 7);
    r('#2c64b0', bottom - 2, 2);
    if (GLINTS.has(at)) r('#88c0f4', top + 6, Math.min(4, bottom - top - 8));
    if (stage === 0) r('#f8f8f8', top, Math.max(1, foam - 1));
    else {
      // The crest tumbles down the face
      r('#d8f0ff', top - 1, Math.min(foam + 6, bottom - top));
      r('#f8f8f8', top - 1, foam + 3);
      if (GLINTS.has((at + frame * 2) % FOAM.length)) r('#f8f8f8', bottom - 1, 1);
    }
  }
}
