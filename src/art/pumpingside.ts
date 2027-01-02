/** The face of the sewage pumping station with the round red grille and the green bins, head on. */

type Ctx = CanvasRenderingContext2D;

const C = {
  line: '#484440', wall: '#dccfb0', light: '#ece2c8', shade: '#b8a888', seam: '#6c7478', base: '#8c8880', column: '#8494a4', columnLight: '#b0bcc8',
  rust: '#7c4840', rustDark: '#54302c', red: '#c84430', redDark: '#8c2c24', hollow: '#2c2428',
  bin: '#3c7c40', binLight: '#5ca458', binDark: '#285830', grey: '#585c68', greyLight: '#7c8090', white: '#f0f0e8',
  paving: '#dccdb0', pavingLine: '#c8b898', shadow: 'rgba(40,40,72,.25)',
};

const eavesOf = (tile: number) => 2 * tile + 4;
/** Centre of the round grille in the face head on. */
export const GRILLE = { x: 64, y: eavesOf(16) + 21 };

/** 7×6 tiles: only what is under the eaves is used. */
export function drawGrilleFace(c: Ctx, tile: number) {
  const [ox, oy] = [0, 0];
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };
  const disc = (color: string, cx: number, cy: number, radius: number) => {
    for (let dy = -radius; dy < radius; dy++) {
      const half = Math.round(Math.sqrt(radius ** 2 - (dy + 0.5) ** 2));
      r(color, cx - half, cy + dy, half * 2, 1);
    }
  };
  const width = 7 * tile;
  const height = 6 * tile;
  const eaves = eavesOf(tile);
  const ground = height - 11;

  // Front: slabs separated by dark seams
  r(C.shade, 0, eaves, width, ground - eaves);
  r(C.wall, 3, eaves, width - 6, ground - eaves);
  for (let y = eaves + 17, row = 0; y < ground; y += 7, row++) {
    for (let x = 30 + (row % 2) * 9; x < width - 6; x += 18) {
      r(C.shade, x, y - 6, 1, 6);
      r(C.light, x + 2, y - 5, 9, 1);
    }
    r(C.seam, 21, y, width - 24, 1);
  }
  r(C.shade, width - 5, eaves, 2, ground - eaves);
  r(C.base, 0, ground - 4, width, 4);

  // Cornice
  r(C.light, 0, eaves, width, 10);
  r(C.seam, 0, eaves + 5, width, 1);
  r(C.shade, 0, eaves + 9, width, 1);
  r(C.line, 0, eaves, width, 1);
  r(C.shadow, 3, eaves + 10, width - 6, 2);

  // Corner column and rusty grille
  r(C.column, 3, eaves + 10, 6, ground - eaves - 10);
  r(C.columnLight, 4, eaves + 10, 2, ground - eaves - 10);
  r(C.rust, 9, eaves + 11, 12, ground - eaves - 15);
  for (let x = 11; x < 21; x += 3) r(C.rustDark, x, eaves + 11, 1, ground - eaves - 15);
  for (let y = eaves + 14; y < ground - 4; y += 4) r(C.rustDark, 9, y, 12, 1);

  // Round grille with eight spokes
  const [cx, cy] = [GRILLE.x, GRILLE.y];
  disc(C.redDark, cx, cy, 15);
  disc(C.red, cx, cy, 14);
  disc(C.hollow, cx, cy, 11);
  for (let i = -11; i < 11; i++) {
    r(C.red, cx + i, cy - 1, 1, 2);
    r(C.red, cx - 1, cy + i, 2, 1);
    if (Math.abs(i + 0.5) > 8) continue;
    r(C.red, cx + i, cy + i, 1, 1);
    r(C.red, cx + i, cy - i - 1, 1, 1);
  }

  // Pavement
  r(C.paving, 0, ground, width, height - ground);
  r(C.pavingLine, 0, height - 1, width, 1);
  for (let x = 12; x < width; x += 16) r(C.pavingLine, x, ground, 1, height - ground);
  r(C.shadow, 0, ground, width, 2);

  // Two green bins and a small grey one in between
  const bin = (x: number, y: number, w: number, h: number, body: string, light: string, dark: string) => {
    r(C.shadow, x, y + h, w + 3, 3);
    r(C.line, x + 2, y + h, 3, 3);
    r(C.line, x + w - 5, y + h, 3, 3);
    r(dark, x, y, w, h);
    r(body, x + 1, y + 4, w - 3, h - 5);
    r(light, x - 1, y, w + 2, 3);
    r(dark, x - 1, y + 3, w + 2, 1);
    r(C.white, x + w / 2 - 2, y + 9, 4, 4);
  };
  bin(31, height - 20, 24, 16, C.bin, C.binLight, C.binDark);
  bin(59, height - 18, 10, 14, C.grey, C.greyLight, C.line);
  bin(73, height - 20, 24, 16, C.bin, C.binLight, C.binDark);
}
