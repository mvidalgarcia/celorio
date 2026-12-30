/** «Las Cancelas»: a salmon house with a gabled wing, a balcony over an arched porch, a bougainvillea and an iron gate. */
import type { Building } from '../core/map.ts';
import { write } from './lettering.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  roof: '#c86840', roofLight: '#e48c60', roofDark: '#a04c30', ridge: '#f0a880', gutter: '#543430',
  wall: '#dc6c58', wallLight: '#ec8870', wallDark: '#b85448', eaves: '#f0e4d4', eavesShade: '#c8b8a8',
  stone: '#a8a094', stoneLight: '#c8c0b0', stoneDark: '#847c74', seam: '#6c645c',
  frame: '#a87848', frameDark: '#74482c', blind: '#c88c60', blindLight: '#dca478', glass: '#3c4c60', glassLight: '#9cb8d0',
  iron: '#2c2830', wood: '#5c3828', woodLight: '#8c5838', hollow: '#4c2c2c', hollowLight: '#944840',
  step: '#c86048', stepLight: '#e08468', stepDark: '#944030', path: '#b8b0a0',
  flower: '#b82ca0', flowerLight: '#e058c0', flowerDark: '#7c1c78', leaf: '#3c8c44', bush: '#8cb838', bushLight: '#c0dc60', bushDark: '#588828',
  hydrangea: '#f0c0d0', hydrangeaLight: '#fce8ec', hydrangeaDark: '#d090b0',
  screen: '#1c5c48', screenLight: '#287058', screenDark: '#144838', post: '#308868',
  render: '#aca498', renderLight: '#ccc4b8', renderDark: '#847c74', letters: '#28242c', shadow: 'rgba(40,40,72,.25)',
};

/** Draws the house and its front garden with the top-left corner at (ox, oy). Designed for 14×12 tiles, over grass. */
export function drawCancelas(c: Ctx, b: Building, ox: number, oy: number, tile: number) {
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };
  /** Always the same scatter for the same spot. */
  const chance = (x: number, y: number) => ((x * 73 + y * 151 + x * y * 7) % 101) / 101;
  const masonry = (x0: number, y0: number, w: number, h: number) => {
    r(C.seam, x0, y0, w, h);
    for (let y = 0, row = 0; y < h; y += 4, row++)
      for (let x = row % 2 ? -3 : 0; x < w; x += 7) {
        const from = Math.max(0, x);
        const wide = Math.min(w, x + 6) - from;
        const high = Math.min(3, h - y);
        if (wide < 1) continue;
        r([C.stone, C.stoneLight, C.stoneDark][Math.floor(chance(x0 + x + 9, y0 + y) * 3)], x0 + from, y0 + y, wide, high);
      }
  };

  /** A round clump of leaves or petals, ragged at the edges. */
  const clump = (cx: number, cy: number, rx: number, ry: number, [dark, plain, light]: string[], leaf?: string) => {
    for (let y = -ry; y <= ry; y += 2)
      for (let x = -rx; x <= rx; x += 2) {
        if ((x / rx) ** 2 + (y / ry) ** 2 > 0.7 + chance(cx + x, cy + y) * 0.4) continue;
        const n = chance(cx + x + 5, cy + y + 3);
        const low = (x / rx + y / ry) / 4;
        r(leaf && n > 0.47 && n < 0.54 ? leaf : n < 0.3 - low ? light : n > 0.7 - low ? dark : plain, cx + x, cy + y, 2, 2);
      }
  };

  const width = b.rows[0].length * tile;
  const height = b.rows.length * tile;
  const ground = height - 38;
  // The wing on the left, with its gable to the front, and the porch beside it
  const wing = { x: 10, w: 106, eaves: ground - 66 };
  const side = { x: wing.x + wing.w, w: 62, eaves: ground - 58 };
  const middle = wing.x + wing.w / 2;
  const floor = ground - 36; // of the balcony

  // Roof over the balcony, sloping to the front
  r(C.roofLight, side.x, 26, side.w + 6, 16);
  r(C.roof, side.x, 42, side.w + 6, side.eaves - 46);
  for (let y = 30; y < side.eaves - 3; y += 5)
    for (let x = side.x + (y % 2) * 4; x < side.x + side.w; x += 8) r(y < 42 ? C.roof : C.roofDark, x, y, 5, 1);
  r(C.ridge, side.x, 41, side.w + 6, 2);
  r(C.gutter, side.x, 25, side.w + 6, 1);
  r(C.eaves, side.x, side.eaves - 3, side.w + 6, 2);
  r(C.gutter, side.x, side.eaves - 4, side.w + 6, 1);

  // Chimney
  masonry(side.x + 44, 14, 14, 34);
  r(C.shadow, side.x + 58, 30, 5, 18);
  r(C.gutter, side.x + 41, 10, 20, 4);
  r(C.roofLight, side.x + 41, 10, 20, 1);

  // Balcony: the wall at the back, its window, and the railing
  r(C.wallDark, side.x, side.eaves - 1, side.w, floor - side.eaves + 1);
  r(C.shadow, side.x, side.eaves - 1, side.w, 4);
  r(C.shadow, side.x, side.eaves - 1, 5, floor - side.eaves + 1);
  r(C.frame, side.x + 8, side.eaves + 4, 18, floor - side.eaves - 4);
  r(C.glass, side.x + 10, side.eaves + 6, 14, floor - side.eaves - 6);
  r(C.frame, side.x + 16, side.eaves + 6, 2, floor - side.eaves - 6);
  r(C.gutter, side.x + side.w - 12, side.eaves, 2, floor - side.eaves);
  for (let x = side.x + 1; x < side.x + side.w; x += 4) r(C.iron, x, floor - 14, 2, 14);
  r(C.wood, side.x, floor - 15, side.w + 1, 2);

  // Arched porch
  r(C.wall, side.x, floor, side.w, ground - floor);
  r(C.wood, side.x, floor - 1, side.w + 2, 3);
  r(C.shadow, side.x, floor + 2, side.w, 1);
  masonry(side.x, ground - 16, side.w, 16);
  const arch = side.x + 34;
  for (let y = 0; y < 30; y++) {
    const half = y < 19 ? Math.round(Math.sqrt(19 ** 2 - (19 - y - 0.5) ** 2)) : 19;
    r(C.wallLight, arch - half - 2, ground - 30 + y, half * 2 + 4, y < 14 ? 1 : 0);
    r(C.hollow, arch - half, ground - 30 + y, half * 2, 1);
    if (y > 5) r(C.hollowLight, arch, ground - 30 + y, Math.max(0, half - 4), 1);
  }
  r(C.iron, arch - 16, ground - 21, 12, 21); // front door
  r(C.wood, arch - 15, ground - 20, 4, 19);
  r(C.wood, arch - 10, ground - 20, 4, 19);
  r(C.woodLight, arch + 1, ground - 9, 12, 2); // table
  r(C.wood, arch + 2, ground - 7, 1, 6);
  r(C.wood, arch + 11, ground - 7, 1, 6);

  // Roof of the wing: its ridge runs back from the gable
  const gable = 14;
  const reach = wing.w / 2 + 6;
  for (let y = 6; y < wing.eaves + 2; y++) {
    r(C.roofLight, middle - reach, y, reach, 1);
    r(C.roof, middle, y, reach, 1);
    if (y % 5 === 0)
      for (let i = 4 + (y % 2) * 4; i < reach - 6; i += 8) {
        r(C.roof, middle - i - 5, y, 5, 1);
        r(C.roofDark, middle + i, y, 5, 1);
      }
  }
  r(C.gutter, middle - reach, 5, reach * 2, 1);
  r(C.ridge, middle - 1, 5, 2, wing.eaves - gable - 4);
  for (let dx = 0; dx < reach; dx++) {
    const y = wing.eaves - gable + Math.round((dx * gable) / reach);
    for (const x of [middle - dx - 1, middle + dx]) {
      const inside = dx < wing.w / 2;
      r(C.gutter, x, y - 2, 1, 2);
      r(C.eaves, x, y, 1, 3);
      r(C.eavesShade, x, y + 3, 1, 1);
      if (inside) r(C.wall, x, y + 4, 1, ground - y - 4);
    }
  }
  r(C.wallLight, wing.x, wing.eaves + 4, 2, ground - wing.eaves - 4);
  r(C.wallDark, wing.x + wing.w - 2, wing.eaves + 4, 2, ground - wing.eaves - 4);
  masonry(wing.x, ground - 16, wing.w, 16);

  // Two windows on each floor: the first blind is down, and the ones below have bars
  [wing.x + 17, wing.x + 63].forEach((x, i) => {
    const top = wing.eaves + 7;
    r(C.frameDark, x, top, 26, 21);
    r(C.frame, x + 2, top + 1, 22, 19);
    r(C.blind, x + 2, top + 1, 22, i ? 9 : 19);
    for (let y = 2; y < (i ? 9 : 19); y += 3) r(C.blindLight, x + 2, top + y, 22, 1);
    if (i) for (const dx of [3, 10, 17]) {
      r(C.glass, x + dx, top + 11, 6, 8);
      r(C.glassLight, x + dx, top + 11, 4, 4);
    }
    r(C.eavesShade, x - 1, top + 21, 28, 1);

    const low = ground - 28;
    r(C.frameDark, x + 1, low, 24, 21);
    r(C.frame, x + 2, low + 1, 22, 19);
    for (const dx of [4, 11, 18]) {
      r(C.glass, x + dx, low + 2, 5, 17);
      r(C.glassLight, x + dx, low + 2, 2, 5);
    }
    for (let dx = -2; dx <= 27; dx += 4) r(C.iron, x + dx, low - 3, 1, 26);
    for (const dy of [-2, 9, 22]) r(C.iron, x - 2, low + dy, 30, 1);
    r(C.iron, x + 11, low - 5, 4, 2);
  });
  // Lantern on the corner
  r(C.iron, wing.x - 5, wing.eaves + 22, 6, 1);
  r(C.iron, wing.x - 6, wing.eaves + 24, 5, 7);
  r(C.bushLight, wing.x - 5, wing.eaves + 25, 3, 4);

  // Steps from the porch down to the gate, with a stone kerb on each side
  masonry(arch - 23, ground, 46, 22);
  for (let i = 0; i < 6; i++) {
    r(C.stepLight, arch - 18, ground + i * 4 - 1, 36, 1);
    r(C.step, arch - 18, ground + i * 4, 36, 2);
    r(C.stepDark, arch - 18, ground + i * 4 + 2, 36, 1);
  }
  r(C.path, arch - 23, ground + 22, 46, height - ground - 22);

  // Bougainvillea, reaching the end of the balcony, and a bright bush at its foot
  const petals = [C.flowerDark, C.flower, C.flowerLight];
  clump(side.x + side.w + 2, floor - 6, 9, 9, petals, C.leaf);
  clump(side.x + side.w + 16, floor + 12, 20, 16, petals, C.leaf);
  clump(side.x + side.w + 24, ground - 4, 19, 20, petals, C.leaf);
  clump(side.x + side.w + 2, ground - 2, 11, 12, [C.bushDark, C.bush, C.bushLight]);

  // Low wall with a green screen on top, and hydrangeas looking over it
  const pillar = 11;
  const gate = { x: arch - 17, w: 34 };
  const low = height - 17;
  const end = gate.x - pillar;
  r(C.screen, end, low - 22, 6, 22);
  r(C.screen, 0, low - 22, end, 22);
  for (let x = 1; x < end; x += 3) r(x % 2 ? C.screenDark : C.screenLight, x, low - 22, 1, 22);
  r(C.screenDark, 0, low - 22, end, 1);
  for (const x of [2, 56, end - 5]) r(C.post, x, low - 24, 2, 24);
  for (const [x, y, size] of [[46, -22, 6], [56, -25, 7], [66, -22, 5], [47, -13, 4]])
    clump(x, low + y, size, size - 1, [C.hydrangeaDark, C.hydrangea, C.hydrangeaLight]);
  const rendered = (x: number, y: number, w: number) => {
    r(C.render, x, y, w, height - y);
    for (let dy = 3; dy < height - y; dy += 3)
      for (let dx = 0; dx < w; dx += 5) if (chance(x + dx, y + dy) > 0.72) r(C.renderDark, x + dx, y + dy, Math.min(3, w - dx), 1);
  };
  rendered(0, low, end);
  r(C.renderLight, 0, low, end, 3);
  r(C.renderDark, 0, low + 3, end, 1);

  // The walls sweep up to the pillars of the gate
  const crest = height - 32;
  for (let i = 0; i < 12; i++) rendered(end - 1 - i, low - Math.round((low - crest) * (1 - i / 12) ** 2), 1);
  const after = gate.x + gate.w + pillar;
  for (let x = after; x < width; x++) rendered(x, height - 21 - Math.round(11 * Math.max(0, 1 - (x - after) / 12) ** 2), 1);
  for (const x of [end, gate.x + gate.w]) {
    rendered(x, crest, pillar);
    r(C.renderDark, x + pillar - 1, crest, 1, height - crest);
    r(C.renderLight, x - 1, crest - 2, pillar + 2, 2);
    r(C.render, x + 3, crest - 4, pillar - 6, 2);
    for (const [dy, inset] of [[0, 4], [1, 3], [2, 2], [3, 2], [4, 2], [5, 2], [6, 3]]) r(C.render, x + inset, crest - 11 + dy, pillar - inset * 2, 1);
    r(C.renderLight, x + 3, crest - 10, 3, 3);
  }
  r(C.iron, end + 2, crest + 5, 6, 8); // letter box
  r(C.renderDark, end + 3, crest + 7, 4, 1);

  // The gate that gives the house its name: two iron leaves
  for (let i = 0; i < gate.w; i += 4) r(C.iron, gate.x + i, crest + 2 - Math.round(Math.sin((i / gate.w) * Math.PI) * 5), 1, height - crest - 4 + Math.round(Math.sin((i / gate.w) * Math.PI) * 5));
  for (let i = 0; i < gate.w; i++) r(C.iron, gate.x + i, crest + 2 - Math.round(Math.sin((i / gate.w) * Math.PI) * 5), 1, 1);
  for (const y of [crest + 9, height - 9]) r(C.iron, gate.x, y, gate.w, 1);
  r(C.iron, gate.x + gate.w / 2 - 1, crest - 3, 2, height - crest + 1);

  // The name, in iron letters on the wall
  r(C.render, after - 10, height - 20, 43, 19);
  write(r, 'LAS', C.letters, after - 9, height - 19);
  write(r, 'CANCELAS', C.letters, after - 9, height - 10);
  r(C.shadow, 0, height - 1, width, 1);
}
