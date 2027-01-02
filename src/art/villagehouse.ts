/**
 * The ordinary houses of the village, of any shape. They are drawn by stretches of façade: the columns in a row whose
 * south wall is on the same line. Each house keeps its style: whitewashed with a wooden balcony, of stone, with a
 * glazed gallery, like those of the emigrants who came back from America, or plain with shutters.
 */
import { hash } from '../core/route.ts';
import type { Building } from '../core/map.ts';

type Ctx = CanvasRenderingContext2D;
type Rect = (color: string, x: number, y: number, w: number, h: number) => void;

const C = {
  stone: '#b8ac98', stoneLight: '#d0c4b0', stoneDark: '#988c7c', seam: '#80766a', quoin: '#d8ccb8',
  wood: '#8c5430', woodLight: '#b07444', woodDark: '#583420', frame: '#f8f8f4', frameDark: '#c8c8c0',
  glass: '#587090', glassLight: '#a8d0e8', leaf: '#48984c', flowers: ['#e04858', '#f088b0', '#f8c840'],
  shadow: 'rgba(40,40,64,.28)', chimney: '#ecdcc8', chimneyDark: '#c4b094', garage: '#b8b4ac', garageDark: '#94908c',
  moss: '#8c9454', lichen: '#dcb878', pipe: '#8c6c58', pipeLight: '#b89880', blind: '#e8e4d8', blindDark: '#c4beae', aerial: '#50505c', aerialLight: '#9c9ca8',
  unit: '#ecece8', unitDark: '#a8a8ac', lamp: '#2c2c38', glow: '#f8ecb0', pot: '#b86038', potDark: '#8c4428', plate: '#3858a0',
};
type Style = {
  /** Blocks of flats: a painted strip under the eaves, tiles at the foot, balconies of glass, and a shop on the ground floor. */
  top?: string;
  foot?: string;
  glassBalcony?: boolean;
  shop?: boolean;
  wall: string;
  shade: string;
  trim: string;
  kind: 'balcony' | 'stone' | 'gallery' | 'shutters' | 'plain' | 'manor' | 'flats' | 'stoneflats';
  /** Only in real fronts: ground floor of another colour, band between floors, stone at the foot, window frames, blinds and a metal balcony. */
  lower?: string;
  band?: string;
  plinth?: string[];
  frame?: string;
  blind?: [string, string];
  rail?: string;
  /** Colour of the window's own woodwork, when it is not that of its surround. */
  sash?: string;
  /** Brickwork: upstairs and on the corners. */
  brick?: boolean;
  /** Iron bars on the ground floor windows. */
  grille?: string;
  /** Balconies of glass under a steel rail. */
  glassRail?: boolean;
  /** Porch with a wooden railing beside the door. */
  porch?: boolean;
};
const STYLES: Style[] = [
  { wall: '#f8f4ea', shade: '#d4d0c4', trim: '#487848', kind: 'balcony' },
  { wall: '#c0b4a0', shade: '#988c7c', trim: '#8c5430', kind: 'stone' },
  { wall: '#f0cc80', shade: '#cca460', trim: '#f8f8f4', kind: 'gallery' },
  { wall: '#f4e4c8', shade: '#d4c0a0', trim: '#a04038', kind: 'shutters' },
  { wall: '#a8ccd8', shade: '#84a8b8', trim: '#f8f8f4', kind: 'gallery' },
  { wall: '#f0c4ac', shade: '#cc9c84', trim: '#487088', kind: 'shutters' },
  { wall: '#f4ecd8', shade: '#d0c4ac', trim: '#8c5430', kind: 'balcony' },
];
/** The houses whose real front is known, by their id in OpenStreetMap. The rest get one of the styles of the village. */
const ERIA: Style = { wall: '#f4e4b4', shade: '#d0bc88', trim: '#e8e4dc', kind: 'flats', top: '#c06858', foot: '#a85040', glassBalcony: true };
const LOOKS: Record<number, Style> = {
  // Green upstairs, cream below over a foot of pink stone, with brown windows
  563485034: { wall: '#ccdcc4', shade: '#a8bca0', trim: '#6c4430', kind: 'plain', lower: '#f0e4c0', band: '#f8f4e0',
    plinth: ['#c89078', '#b07c68', '#dcae94'], frame: '#6c4430', blind: ['#7c5440', '#5c3c2c'] },
  // White under slate, with a balcony of dark railings
  1313606765: { wall: '#f8f8f4', shade: '#d4d4d0', trim: '#40444c', kind: 'plain', rail: '#30343c' },
  // Red render on rubble stone, pale window surrounds and brown blinds
  563460983: { wall: '#b4503c', shade: '#90382c', trim: '#6c4430', kind: 'plain', plinth: ['#b8ac98', '#988c7c', '#d0c4b0'],
    frame: '#d0ccc0', sash: '#8c5430', blind: ['#a46c44', '#7c4c30'] },
  // Brick upstairs and on the corners, white below, with barred windows
  563457259: { wall: '#b07c64', shade: '#8c5c48', trim: '#6c4430', kind: 'plain', lower: '#f4f2ec', brick: true,
    sash: '#8c5430', blind: ['#8c5840', '#6c3c2c'], grille: '#30343c' },
  // The old white manor: stone corners, brown woodwork, a wooden balcony and a glazed gallery
  563460982: { wall: '#f8f6f0', shade: '#d8d4c8', trim: '#8c5430', kind: 'manor', frame: '#8c5430' },
  // Camín Ería de Vega: three floors of cream render under a red strip, glass balconies, a laundry on the street
  563485039: { ...ERIA, shop: true }, 563485040: ERIA, 563485041: ERIA,
  // East end of Camín Ería de Vega: white, faced with small white tiles
  563460987: { wall: '#f4f4ee', shade: '#d4d4cc', trim: '#8c5430', kind: 'plain' },
  // Block of flats in ochre render, its balconies faced with pale stone
  563457245: { wall: '#ecc884', shade: '#c8a060', trim: '#484c54', kind: 'flats' },
  // Block of flats faced with grey stone, under a flat roof, with green blinds and glass balconies
  563460985: { wall: '#c4c4bc', shade: '#9c9c98', trim: '#68887c', kind: 'stoneflats' },
  // Green, with white surrounds, brown windows and a porch
  563457243: { wall: '#5c9868', shade: '#447850', trim: '#8c5430', kind: 'plain', sash: '#8c4c30', porch: true },
  // White chalet with wooden windows and glass balconies
  563460981: { wall: '#f8f8f4', shade: '#d4d4d0', trim: '#a8703c', kind: 'plain', frame: '#b07444', glassRail: true },
  // White over a foot of grey stone slabs, with black bars on the windows
  563457199: { wall: '#f8f8f4', shade: '#d4d4d0', trim: '#30343c', kind: 'plain', plinth: ['#8c9098', '#7c8088', '#9ca0a8'],
    grille: '#2c2c38' },
};
const TILES = [
  { roof: '#d8704c', light: '#f09068', dark: '#a84c34' },
  { roof: '#c8603c', light: '#e07c50', dark: '#943c28' },
  { roof: '#dc8058', light: '#f4a078', dark: '#b05c3c' },
];
const SLATES = [
  { roof: '#6c7484', light: '#8c94a4', dark: '#4c5464' },
  { roof: '#747480', light: '#9494a0', dark: '#54545f' },
];

/** What one cell of the house shows: which stretch of its façade it is in, or its place on the roof. */
export type HouseCell = {
  /** Stretch of façade or of roof under which it is: how many tiles wide, and which one of them this is. */
  wide: number;
  at: number;
  /** Rows from the top of its column, and how many the roof and the façade have. */
  row: number;
  roof: number;
  front: number;
  /** Tile of the stretch with the front door, or -1. */
  door: number;
  /** Is there more of the same house, with the same ridge, on that side? */
  left: boolean;
  right: boolean;
};

export function drawHouseCell(c: Ctx, b: Building, cell: HouseCell, px: number, py: number, tile: number) {
  c.save();
  c.beginPath();
  c.rect(px, py, tile, tile);
  c.clip();
  const ox = px - cell.at * tile;
  const front = cell.row >= cell.roof;
  const oy = front ? py - (cell.row - cell.roof) * tile : py;
  const r: Rect = (color, x, y, w, h) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };
  const kind = LOOKS[b.id]?.kind;
  if (front && (kind === 'flats' || kind === 'stoneflats')) drawFlats(r, LOOKS[b.id], cell, tile);
  else if (front) drawFront(r, b, cell, tile);
  else if (kind === 'stoneflats') drawFlatRoof(r, b, cell, tile);
  else drawRoof(r, LOOKS[b.id]?.top ? { ...b, roof: 'tile' } : b, cell, tile); // red in the aerial photo, whatever the scan says
  c.restore();
}

function drawRoof(r: Rect, b: Building, { wide, at, row, roof, left, right }: HouseCell, tile: number) {
  const p = b.roof === 'slate' ? SLATES[b.id % SLATES.length] : TILES[b.id % TILES.length];
  const ridge = Math.max(0, Math.round(roof * 0.42) - 1);
  const near = row > ridge;
  const x0 = at * tile;
  const [main, line, spark] = near ? [p.roof, p.dark, p.light] : [p.dark, p.roof, p.roof];
  r(main, x0, 0, tile, tile);
  for (let y = 0; y < tile; y += 4) {
    r(line, x0, y + 3, tile, 1);
    for (let x = (row * 4 + y / 4) % 2 ? 1 : 4; x < tile; x += 6) r(spark, x0 + x, y + 1, 2, 1);
  }
  // Tiles that were replaced, and others with moss or lichen, more on the side that gets no sun
  for (let k = 0; k < 5; k++) {
    const h = hash(b.id * 31 + at * 7 + k, row * 13 + k);
    if (h > (near ? 0.34 : 0.5)) continue;
    const [u, v] = [Math.floor(h * 977) % 13, (Math.floor(h * 3571) % 4) * 4];
    r(b.roof === 'slate' ? (k % 2 ? p.dark : p.light) : k === 0 ? C.moss : k === 1 ? C.lichen : k % 2 ? p.dark : p.light, x0 + u, v + (k === 0 ? 2 : 0), 3, k === 0 ? 1 : 2);
  }
  // The last course, over the gutter
  if (row === roof - 1) for (let x = 0; x < tile; x += 4) {
    r(p.dark, x0 + x, 13, 4, 3);
    r(p.light, x0 + x, 13, 3, 2);
  }
  if (row === ridge && roof > 1) {
    r(p.light, x0, 12, tile, 3);
    r(p.dark, x0, 15, tile, 1);
    for (let x = 4; x < tile; x += 6) r(p.roof, x0 + x, 12, 1, 3);
  }
  if (row === 0) r(p.dark, x0, 0, tile, 1);
  if (!left) {
    r(p.light, x0, 0, 2, tile);
    r(p.dark, x0 + 2, 0, 1, tile);
  }
  if (!right) {
    r(p.light, x0 + tile - 3, 0, 1, tile);
    r(p.dark, x0 + tile - 2, 0, 2, tile);
  }
  // A chimney on the ridge of each stretch, and now and then a skylight
  const stack = Math.floor(hash(b.id, wide) * (wide - 2)) + 1;
  if (wide >= 4 && roof > 2 && row === ridge && at === stack) {
    // Of stone in some houses, plastered in the others, with its little roof over the smoke
    const stony = hash(b.id, 21) > 0.5;
    r(C.shadow, x0 + 12, 6, 4, 10);
    r(stony ? C.stone : C.chimney, x0 + 4, 3, 8, 13);
    r(stony ? C.stoneDark : C.chimneyDark, x0 + 9, 3, 3, 13);
    if (stony) for (const [u, v] of [[4, 6], [7, 9], [5, 12], [9, 6], [10, 12]]) r(C.seam, x0 + u, v, 2, 1);
    r(C.woodDark, x0 + 5, 3, 6, 2);
    r(p.dark, x0 + 3, 1, 10, 3);
    r(p.light, x0 + 3, 1, 10, 1);
  }
  // Television aerial, or a dish, on the side without a chimney
  const mast = (stack + 2) % wide;
  if (wide >= 3 && roof > 2 && row === ridge && at === mast && at !== stack) {
    if (hash(b.id, 22) > 0.45) {
      r(C.aerial, x0 + 7, 0, 1, 13);
      r(C.aerialLight, x0 + 2, 1, 12, 1);
      for (const u of [2, 5, 9, 13]) r(C.aerial, x0 + u, 0, 1, 4);
      r(C.aerialLight, x0 + 4, 6, 7, 1);
    } else {
      r(C.shadow, x0 + 6, 8, 7, 4);
      r(C.aerial, x0 + 7, 7, 2, 6);
      r(C.unitDark, x0 + 3, 2, 8, 6);
      r(C.unit, x0 + 4, 2, 6, 5);
      r(C.aerial, x0 + 7, 4, 2, 1);
    }
  }
  if (wide >= 5 && roof - ridge > 2 && row === ridge + 1 && at === 1 + ((stack + 1) % (wide - 2)) && hash(b.id, 5) > 0.4) {
    r(C.frame, x0 + 3, 4, 10, 9);
    r(C.glass, x0 + 4, 5, 8, 7);
    r(C.glassLight, x0 + 4, 5, 4, 3);
  }
}

/** Gravel behind a parapet, with white chimneys here and there. */
function drawFlatRoof(r: Rect, b: Building, { at, row, roof, left, right }: HouseCell, tile: number) {
  const x0 = at * tile;
  r('#a4a4a0', x0, 0, tile, tile);
  for (let k = 0; k < 6; k++) {
    const h = hash(b.id + at * 7 + k, row * 13);
    r(k % 2 ? '#8c8c8c' : '#b8b8b4', x0 + Math.floor(h * 977) % 15, Math.floor(h * 3571) % 15, 1, 1);
  }
  if (row === 0) r('#d8d8d0', x0, 0, tile, 3);
  if (row === roof - 1) r('#d8d8d0', x0, 12, tile, 4);
  if (!left) r('#d8d8d0', x0, 0, 3, tile);
  if (!right) r('#d8d8d0', x0 + tile - 3, 0, 3, tile);
  if (row === 1 && at % 7 === 3) {
    r(C.shadow, x0 + 11, 6, 4, 9);
    r(C.frame, x0 + 4, 3, 8, 11);
    r(C.aerial, x0 + 3, 2, 10, 2);
  }
}

/** A block of flats: one floor on each row of its façade, and the same bays all along it. */
function drawFlats(r: Rect, s: Style, { wide, front, door }: HouseCell, tile: number) {
  const stony = s.kind === 'stoneflats';
  const [w, h] = [wide * tile, front * tile];
  r(s.wall, 0, 0, w, h);
  if (stony)
    for (let y = 3, row = 0; y < h; y += 4, row++) {
      r(s.shade, 0, y, w, 1);
      for (let x = row % 2 ? 3 : 7; x < w; x += 8) r(s.shade, x, y - 3, 1, 3);
    }
  for (let f = 0; f < front; f++)
    for (let t = 0; t < wide; t++) {
      const [x, y] = [t * tile, f * tile];
      const low = f === front - 1;
      if (low && t === door) {
        r(C.frame, x + 2, y + 2, 12, 14);
        r(s.trim, x + 3, y + 3, 10, 13);
        r(C.glass, x + 4, y + 4, 8, 12);
        r(s.trim, x + 7, y + 4, 2, 12);
      } else if (t % 3 === 1) {
        // Balcony
        r(stony ? '#d8cc84' : s.shade, x, y + 2, tile, 12);
        r(s.trim, x + 5, y + 4, 6, 10);
        r(C.glassLight, x + 6, y + 5, 2, 5);
        if (s.glassBalcony) {
          r('#a8c8d8', x + 1, y + 9, tile - 2, 5);
          r('#d8e8f0', x + 2, y + 10, 4, 3);
          r(C.aerial, x, y + 8, tile, 1);
        } else if (stony) {
          r('rgba(168,208,232,.55)', x, y + 10, tile, 4);
          r(C.unitDark, x, y + 9, tile, 1);
        } else {
          r('#e0d8c4', x, y + 9, tile, 6);
          r('#c4bca8', x, y + 12, tile, 1);
          r(C.aerial, x, y + 8, tile, 1);
        }
      } else {
        r(s.trim, x + 2, y + 2, 12, stony ? 13 : 10);
        r(C.glass, x + 3, y + 3, 10, stony ? 11 : 8);
        r(C.glassLight, x + 3, y + 3, 4, 4);
        r(s.trim, x + 8, y + 3, 1, stony ? 11 : 8);
        if (stony && (t + f) % 2) {
          r('#7ca090', x + 3, y + 3, 10, 11);
          for (let k = 5; k < 14; k += 2) r(s.trim, x + 3, y + k, 10, 1);
        }
        if (!stony) r('#e0d8c4', x + 2, y + 12, 12, 2);
      }
      if (f) r(C.shadow, x, y, tile, 1);
    }
  if (s.top) r(s.top, 0, 0, w, 3);
  if (s.foot) {
    for (let t = 0; t < wide; t++) if (t !== door) r(s.foot, t * tile, h - 3, tile, 3);
  }
  if (s.shop) {
    // The laundry at the east end, with the round sign on the corner
    const [x, y] = [w - 4 * tile, h - tile];
    r('#f4f4f0', x, y + 1, 3 * tile, 15);
    for (let i = 0; i < 6; i++) r(i === 2 ? '#c8e0f0' : '#3888d0', x + 1 + i * 8, y + 3, 6, i === 2 ? 13 : 9);
    r('#f4f4f0', w - 9, y - 8, 8, 8);
    r('#c83030', w - 8, y - 7, 6, 6);
    r('#f4f4f0', w - 7, y - 5, 4, 2);
  }
  r(C.shadow, 0, 0, w, 2);
  r(C.shadow, w - 1, 0, 1, h);
}

function masonry(r: Rect, x0: number, y0: number, w: number, h: number, seed: number) {
  r(C.seam, x0, y0, w, h);
  for (let y = 0, row = 0; y < h; y += 4, row++)
    for (let x = row % 2 ? -4 : 0; x < w; x += 8) {
      const from = Math.max(0, x);
      const long = Math.min(w, x + 7) - from;
      if (long > 0) r([C.stone, C.stoneLight, C.stoneDark][Math.floor(hash(seed + x, y * 7 + y0) * 3)], x0 + from, y0 + y, long, Math.min(3, h - y));
    }
}

function drawFront(r: Rect, b: Building, { wide, front, door }: HouseCell, tile: number) {
  const s = LOOKS[b.id] ?? STYLES[b.kind === 'shed' ? 1 : b.id % STYLES.length];
  const [w, h] = [wide * tile, front * tile];
  const ground = h - tile;
  if (s.kind === 'stone') masonry(r, 0, 0, w, h, b.id);
  else {
    r(s.wall, 0, 0, w, h);
    r(C.stoneDark, 0, h - 4, w, 4);
    r(C.stone, 0, h - 4, w, 1);
    if (s.lower) r(s.lower, 0, ground, w, tile - 4);
    if (s.plinth) for (let y = h - 6; y < h; y += 3) for (let x = y % 2 ? -2 : 0; x < w; x += 5) r(s.plinth[Math.floor(hash(b.id + x, y) * 3)], x, y, 4, 2);
    if (s.band && front > 1) r(s.band, 0, ground - 1, w, 3);
    if (s.brick) {
      const courses = (x0: number, y0: number, wd: number, hg: number) => {
        r(s.wall, x0, y0, wd, hg);
        for (let y = 0, row = 0; y < hg; y += 3, row++) {
          r(s.shade, x0, y0 + y + 2, wd, 1);
          for (let x = row % 2 ? 2 : 5; x < wd; x += 6) r(s.shade, x0 + x, y0 + y, 1, 2);
        }
      };
      courses(0, 0, w, ground);
      for (const x of [0, w - 5]) courses(x, ground, 5, tile);
    }
    // Corners of dressed stone
    if (s.kind !== 'shutters' && s.kind !== 'plain' && wide > 2)
      for (let y = 0; y < h; y += 4)
        for (const right of [false, true]) {
          const long = (y / 4) % 2 ? 4 : 6;
          r(C.quoin, right ? w - long : 0, y, long, 3);
          r(C.stoneDark, right ? w - long : 0, y + 3, long, 1);
        }
  }

  const pane = (x: number, y: number, wd: number, hg: number) => {
    r(s.kind === 'stone' ? C.quoin : s.frame ?? C.frame, x - 1, y - 1, wd + 2, hg + 2);
    r(C.glass, x, y, wd, hg);
    r(C.glassLight, x, y, Math.ceil(wd / 2) - 1, Math.ceil(hg / 2));
    r(s.kind === 'stone' ? C.woodDark : s.sash ?? s.frame ?? C.frame, x + Math.floor(wd / 2), y, 1, hg);
    // Roller blind: up, halfway or all the way down. And the sill
    const h = hash(b.id * 5 + x, y + 33);
    if (h < 0.45 && s.kind !== 'shutters') {
      const down = h < 0.12 ? hg : h < 0.28 ? Math.ceil(hg / 2) : 2;
      const [blind, slat] = s.blind ?? [C.blind, C.blindDark];
      r(blind, x, y, wd, down);
      for (let k = 1; k < down; k += 2) r(slat, x, y + k, wd, 1);
    }
    r(s.kind === 'stone' ? C.stoneLight : C.frameDark, x - 1, y + hg + 1, wd + 2, 1);
  };
  const shutters = (x: number, y: number, wd: number, hg: number) => {
    for (const k of [x - 4, x + wd + 1]) {
      r(s.trim, k, y - 1, 3, hg + 2);
      for (let j = 1; j < hg; j += 2) r(C.shadow, k, y - 1 + j, 3, 1);
    }
  };
  const flowers = (x: number, y: number, long: number) => {
    r(C.leaf, x, y, long, 2);
    for (let k = 0; k < long; k += 3) r(C.flowers[(b.id + k) % 3], x + k, y - 1 + (k % 2), 2, 1);
  };

  // Ground floor: the door, windows at its sides and, where there is no door but plenty of wall, a garage
  const garage = b.kind === 'house' && door < 0 && wide >= 4 ? 1 : -9;
  for (let t = 0; t < wide; t++) {
    const x = t * tile;
    if (t === door) {
      r(C.quoin, x + 1, ground, 14, 16);
      if (s.porch) {
        r(C.shadow, x - 14, ground - 1, 44, 3);
        r(s.shade, x + 18, ground, 3, 16);
      }
      r(s.kind === 'shutters' ? s.trim : C.wood, x + 3, ground + 2, 10, 14);
      r(C.shadow, x + 8, ground + 2, 1, 14);
      r(C.glassLight, x + 5, ground + 4, 2, 4);
      r(C.glassLight, x + 10, ground + 4, 2, 4);
      r('#f8d860', x + 10, ground + 10, 1, 2);
      r(C.stoneLight, x, ground + 15, 16, 1);
      // Number of the house, its lamp, and a pot on each side of the step
      r(C.plate, x + 1, ground + 4, 2, 2);
      r(C.lamp, x + 14, ground + 2, 2, 4);
      r(C.glow, x + 14, ground + 3, 1, 2);
      if (hash(b.id, 23) > 0.35)
        for (const u of hash(b.id, 24) > 0.5 ? [0, 14] : [14]) {
          r(C.leaf, x + u - 1, ground + 9, 4, 3);
          r(C.flowers[b.id % 3], x + u, ground + 9, 1, 1);
          r(C.pot, x + u, ground + 12, 3, 3);
          r(C.potDark, x + u + 2, ground + 12, 1, 3);
        }
    } else if (t === garage) {
      r(C.quoin, x, ground + 1, tile * 2 - 1, 15);
      r(C.garage, x + 2, ground + 3, tile * 2 - 5, 13);
      for (let y = 5; y < 15; y += 3) r(C.garageDark, x + 2, ground + y, tile * 2 - 5, 1);
    } else if (t !== garage + 1 && (door < 0 ? t % 2 === (garage > 0 ? 0 : 1) || wide === 1 : Math.abs(t - door) % 2 === 1 || wide < 4)) {
      pane(x + 4, ground + 4, 8, 7);
      if (s.kind === 'shutters') shutters(x + 4, ground + 4, 8, 7);
      if (s.grille) {
        for (let u = 3; u <= 13; u += 3) r(s.grille, x + u, ground + 3, 1, 10);
        r(s.grille, x + 3, ground + 7, 11, 1);
      }
    }
  }
  if (s.porch && door >= 0) {
    const x = door * tile;
    for (const [from, long] of [[x - 14, 15], [x + 15, 15]]) {
      r(C.woodLight, from, ground + 9, long, 1);
      for (let u = 0; u < long; u += 3) r(C.wood, from + u, ground + 10, 1, 5);
      r(C.woodDark, from, ground + 15, long, 1);
    }
  }

  // Upstairs
  if (front > 1) {
    if (s.kind === 'manor' && wide > 5) {
      // Tall windows with their wooden guards, and the gallery towards one end
      for (let t = 1; t < wide - 1; t += 2) {
        if (t >= wide - 5 && t < wide - 2) continue;
        pane(t * tile + 4, 3, 8, 11);
        r(C.woodDark, t * tile + 3, 10, 10, 1);
        for (let u = 3; u < 13; u += 2) r(C.wood, t * tile + u, 11, 1, 4);
      }
      const x0 = (wide - 5) * tile;
      r(C.woodDark, x0, 1, 48, 15);
      for (let x = 2; x < 44; x += 5) {
        r(C.glass, x0 + x, 3, 4, 7);
        r(C.glassLight, x0 + x, 3, 2, 3);
      }
      for (let x = 1; x < 47; x += 3) r(C.woodLight, x0 + x, 11, 1, 4);
      r(C.woodLight, x0, 10, 48, 1);
    } else if ((s.kind === 'balcony' || s.kind === 'manor') && wide >= 4) {
      const [x0, x1] = [8, w - 8];
      for (let x = x0 + 5; x < x1 - 8; x += 16) {
        r(C.woodDark, x, 3, 8, 12);
        pane(x + 1, 4, 6, 9);
      }
      r(C.shadow, x0, ground, x1 - x0, 3);
      r(C.woodLight, x0, 8, x1 - x0, 1);
      r(C.wood, x0, 9, x1 - x0, 1);
      for (let x = x0; x < x1; x += 3) r(C.wood, x, 10, 1, 5);
      r(C.woodDark, x0, 14, x1 - x0, 2);
      for (let x = x0; x < x1; x += 24) r(C.woodDark, x, 2, 2, 13);
      r(C.woodDark, x1 - 2, 2, 2, 13);
      if (s.kind !== 'manor') flowers(x0 + 4, 8, 7);
      if (wide > 5) flowers(x1 - 13, 8, 7);
    } else if (s.kind === 'gallery' && wide >= 4) {
      const long = Math.min(w - 20, 72);
      const x0 = Math.round((w - long) / 2);
      r(C.shadow, x0, ground, long, 2);
      r(C.frame, x0, 2, long, 14);
      for (let x = 2; x < long - 3; x += 5) {
        r(C.glass, x0 + x, 4, 4, 7);
        r(C.glassLight, x0 + x, 4, 2, 4);
        r(C.frame, x0 + x, 7, 4, 1);
      }
      r(C.frameDark, x0, 12, long, 1);
      r(C.frameDark, x0, 15, long, 1);
      if (x0 > 22) for (const x of [x0 - 14, x0 + long + 6]) pane(x, 5, 8, 8);
    } else
      for (let t = 0; t < wide; t++) {
        if (wide > 2 && (door < 0 ? t % 2 === 0 : Math.abs(t - door) % 2 === 1) === (wide % 2 === 1 && door < 0)) continue;
        pane(t * tile + 4, 4, 8, 8);
        if (s.kind === 'shutters') shutters(t * tile + 4, 4, 8, 8);
        else if (s.kind !== 'plain' && hash(b.id + t, 8) > 0.5) flowers(t * tile + 4, 12, 8);
      }
  }
  if (s.rail && front > 1) {
    const [x0, long] = [tile, w - tile * 2];
    r(C.shadow, x0, ground + 1, long, 2);
    r(s.rail, x0, 9, long, 1);
    for (let x = 0; x < long; x += 3) r(s.rail, x0 + x, 10, 1, 5);
    r(C.frameDark, x0 - 1, 15, long + 2, 2);
  }
  if (s.glassRail && front > 1) {
    const [x0, long] = [tile, w - tile * 2];
    r(C.shadow, x0, ground + 1, long, 2);
    r('rgba(200,228,240,.65)', x0, 9, long, 6);
    r(C.aerialLight, x0, 8, long, 1);
    for (let x = 0; x < long; x += 8) r(C.aerialLight, x0 + x, 9, 1, 6);
    r(C.frameDark, x0 - 1, 15, long + 2, 2);
  }
  // Stains of damp under the eaves and above the ground
  if (s.kind !== 'stone')
    for (let k = 0; k < wide * 2; k++) {
      const u = Math.floor(hash(b.id * 3 + k, 41) * (w - 6)) + 2;
      r('rgba(112,104,88,.16)', u, 2, 1 + (k % 2), 3 + Math.floor(hash(b.id + k, 42) * 5));
      if (k % 2) r('rgba(88,112,72,.18)', u, h - 6, 4, 2);
    }
  // Air conditioning on some walls
  if (b.kind === 'house' && wide >= 5 && front > 1 && hash(b.id, 25) > 0.6) {
    const u = (wide - 1) * tile + 2;
    if (s.kind !== 'balcony') {
      r(C.shadow, u + 1, ground + 1, 11, 2);
      r(C.unit, u, ground - 6, 11, 7);
      r(C.unitDark, u + 1, ground - 5, 6, 5);
      r(C.unit, u + 3, ground - 4, 2, 3);
      r(C.unitDark, u, ground, 11, 1);
    }
  }
  // Gutter, and the pipe that comes down from it at one end
  r(C.pipe, 0, 0, w, 1);
  if (wide > 1) {
    const u = hash(b.id, 26) > 0.5 ? 1 : w - 4;
    r(C.pipe, u, 0, 2, h);
    r(C.pipeLight, u, 1, 1, h - 1);
    for (const v of [6, h - 10]) r(C.pipe, u - 1, v, 4, 1);
  }
  // Shadow of the eaves, and the side away from the light
  r(C.shadow, 0, 0, w, 2);
  r(C.shadow, w - 1, 0, 1, h);
}
