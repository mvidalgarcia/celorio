type Ctx = CanvasRenderingContext2D;
export const BALL = { size: 7, frames: 4 };

/** A white ball with its dark patches, in several moments of a turn. */
export function drawBall(c: Ctx, ox: number, frame: number) {
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + x, y, w, h);
  };
  r('#302838', 2, 0, 3, 7);
  r('#302838', 0, 2, 7, 3);
  r('#302838', 1, 1, 5, 5);
  r('#ffffff', 2, 1, 3, 5);
  r('#ffffff', 1, 2, 5, 3);
  r('#ccd0d8', 2, 5, 3, 1);
  for (const [x, y] of [[[3, 3], [1, 2], [5, 4]], [[2, 2], [4, 4], [5, 2]], [[3, 1], [2, 4], [5, 3]], [[4, 2], [1, 3], [3, 5]]][frame]) r('#404050', x, y, 1, 1);
}
