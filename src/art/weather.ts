/** Rain, snow, the splashes on the ground and the umbrellas of the neighbours. */
type Ctx = CanvasRenderingContext2D;

/** Side of the square of falling drops that repeats all over the screen. */
export const FALL = 160;
const noise = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

/** `thick`, from 0 to 1, is how many there are; `lean`, the pixels they go east for each one they fall. */
export function drawRain(c: Ctx, thick: number, lean: number, near: boolean) {
  c.clearRect(0, 0, FALL, FALL);
  const count = Math.round((near ? 8 : 14) + thick * (near ? 50 : 90));
  const long = (near ? 8 : 5) + Math.round(thick * 5);
  for (let i = 0; i < count; i++) {
    const [x, y] = [Math.floor(noise(i + (near ? 0 : 500)) * FALL), Math.floor(noise(i * 3 + 77) * FALL)];
    for (let k = 0; k < long; k++) {
      c.fillStyle = k > long - 3 ? 'rgba(240,248,255,.95)' : 'rgba(184,212,240,.7)';
      c.fillRect((x + Math.round(k * lean) + FALL) % FALL, (y + k) % FALL, 1, 1);
    }
  }
}

export function drawSnow(c: Ctx, thick: number, near: boolean) {
  c.clearRect(0, 0, FALL, FALL);
  const size = near ? 2 : 1;
  c.fillStyle = '#ffffff';
  for (let i = 0; i < 25 + thick * 70; i++) c.fillRect(Math.floor(noise(i + 31) * (FALL - 2)), Math.floor(noise(i * 7 + 3) * (FALL - 2)), size, size);
}

export const SPLASH = { width: 7, height: 5, frames: 3 };
export function drawSplash(c: Ctx, x: number, frame: number) {
  const dot = (dx: number, dy: number, w = 1) => c.fillRect(x + dx, dy, w, 1);
  c.fillStyle = 'rgba(224,240,255,.85)';
  if (frame === 0) return dot(3, 3);
  if (frame === 1) {
    dot(2, 4, 3);
    dot(1, 2);
    dot(5, 2);
    return dot(3, 1);
  }
  dot(1, 4, 2);
  dot(4, 4, 2);
  dot(0, 1);
  dot(6, 1);
}

export const UMBRELLA = { width: 24, height: 18 };
export const UMBRELLAS = ['#34384c', '#a83840', '#2c6c9c', '#3c7c50', '#d8a838', '#744c8c'];
export function drawUmbrella(c: Ctx, ox: number, color: string) {
  const r = (fill: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = fill;
    c.fillRect(ox + x, y, w, h);
  };
  r('#28242c', 15, 9, 1, 9); // stick
  const half = [2, 5, 8, 9, 10, 11, 11, 12];
  half.forEach((h, y) => r('#28242c', 12 - h, y + 1, h * 2, 2));
  half.forEach((h, y) => h > 2 && r(color, 13 - h, y + 1, h * 2 - 2, 1));
  // Ribs, and the light on one side
  r('rgba(255,255,255,.28)', 6, 3, 4, 1);
  r('rgba(255,255,255,.28)', 4, 5, 4, 3);
  r('rgba(0,0,0,.25)', 16, 4, 4, 4);
  for (const [x, y] of [[8, 6], [15, 6], [9, 4], [14, 4]]) r('rgba(0,0,0,.25)', x, y, 1, 3);
  for (const x of [4, 12, 19]) c.clearRect(ox + x, 9, 2, 1);
  r('#28242c', 11, 0, 2, 2);
}
