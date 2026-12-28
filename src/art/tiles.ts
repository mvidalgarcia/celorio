/** Dibuja el mapa en pixel art original, celda a celda. */
import { drawChurch } from './church.ts';
import { doorOf, insideIsland, isStreet, Terrain, type BuildingKind, type WorldMap } from '../core/map.ts';

export const TILE = 16;

type Ctx = CanvasRenderingContext2D;

/** Pseudoaleatorio estable: la misma celda sale siempre igual. */
function hash(x: number, y: number, salt = 0): number {
  let h = Math.imul(x + 7919, 374761393) ^ Math.imul(y + 104729, 668265263) ^ Math.imul(salt + 1, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function rect(c: Ctx, color: string, x: number, y: number, w: number, h: number) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}

/** Qué color base pisa a cuál cuando se redondea una esquina: gana el número mayor. */
const LAYER: Record<Terrain, number> = {
  '~': 0, ',': 1, '.': 2, R: 2, r: 3, g: 4, m: 4, b: 4, T: 4, '#': 4, '+': 4, x: 5, o: 5, d: 6, K: 7, Q: 7, A: 8, P: 8, S: 8, i: 8,
};

function base(t: Terrain): string {
  switch (t) {
    case Terrain.Sea: return '#4a90e0';
    case Terrain.WetSand: return '#d8b888';
    case Terrain.Sand: return '#f4e0a4';
    case Terrain.Boulder: return '#f4e0a4';
    case Terrain.Rock: return '#a49c94';
    case Terrain.Pool: return '#58c8e8';
    case Terrain.Pitch: return '#d08860';
    case Terrain.Island:
    case Terrain.Asphalt: return '#a8a8b4';
    case Terrain.Paved: return '#dccdb0';
    case Terrain.Path: return '#d8b070';
    case Terrain.Steps: return '#c8c0b8';
    case Terrain.Square: return '#ecdcc4';
    case Terrain.Parking: return '#94949f';
    default: return '#84d068';
  }
}

function grass(c: Ctx, x: number, y: number, px: number, py: number) {
  rect(c, '#84d068', px, py, TILE, TILE);
  for (let i = 0; i < 3; i++) {
    const gx = px + Math.floor(hash(x, y, i) * 13);
    const gy = py + Math.floor(hash(x, y, i + 9) * 13);
    rect(c, '#68b850', gx, gy + 1, 1, 2);
    rect(c, '#68b850', gx + 2, gy + 1, 1, 2);
    rect(c, '#a0e080', gx + 1, gy, 1, 2);
  }
  if (hash(x, y, 20) > 0.965) {
    const color = hash(x, y, 21) > 0.5 ? '#f8f8f8' : '#f8d848';
    rect(c, color, px + 6, py + 6, 4, 2);
    rect(c, color, px + 7, py + 5, 2, 4);
    rect(c, '#e08830', px + 7, py + 6, 2, 2);
  }
}

function speckles(c: Ctx, color: string, x: number, y: number, px: number, py: number, n: number) {
  for (let i = 0; i < n; i++)
    rect(c, color, px + Math.floor(hash(x, y, i + 30) * 15), py + Math.floor(hash(x, y, i + 40) * 15), 2, 1);
}

function water(c: Ctx, x: number, y: number, px: number, py: number, frame: number) {
  const row = hash(x, y, 1);
  if (row > 0.55) {
    const wx = px + Math.floor(hash(x, y, 2) * 6) + frame * 2;
    const wy = py + Math.floor(hash(x, y, 3) * 13);
    rect(c, '#88c0f4', wx, wy + 1, 2, 1);
    rect(c, '#88c0f4', wx + 2, wy, 3, 1);
    rect(c, '#88c0f4', wx + 5, wy + 1, 2, 1);
  } else if (row < 0.2) rect(c, '#3c7ccc', px + 3 + frame, py + 9, 7, 1);
}

/** Copa de árbol de `size` píxeles; un árbol grande se reparte entre 2×2 celdas. */
function tree(c: Ctx, px: number, py: number, size: number) {
  const k = size / 32;
  const disc = (color: string, cx: number, cy: number, r: number) => {
    c.fillStyle = color;
    for (let dy = -r; dy < r; dy++) {
      const half = Math.round(Math.sqrt(r * r - (dy + 0.5) ** 2));
      c.fillRect(px + cx - half, py + cy + dy, half * 2, 1);
    }
  };
  const n = (v: number) => Math.round(v * k);
  rect(c, '#5a3c28', px + n(13), py + n(24), n(6), n(8));
  disc('#1c5038', n(16), n(15), n(15));
  disc('#2c7848', n(16), n(14), n(13));
  disc('#48a058', n(14), n(11), n(9));
  disc('#74c468', n(12), n(8), n(4));
}

const SIDES = [[0, -1], [0, 1], [-1, 0], [1, 0]] as const;

function ground(c: Ctx, w: WorldMap, t: Terrain, x: number, y: number, px: number, py: number, frame: number) {
  const is = (dx: number, dy: number, other: Terrain) => w.terrain(x + dx, y + dy) === other;
  if (LAYER[t] === 4) grass(c, x, y, px, py);
  else rect(c, base(t), px, py, TILE, TILE);

  switch (t) {
    case Terrain.Sea:
      water(c, x, y, px, py, frame);
      break;
    case Terrain.Sand:
      speckles(c, '#dcc484', x, y, px, py, 3);
      break;
    case Terrain.WetSand:
      speckles(c, '#c4a070', x, y, px, py, 3);
      if (hash(x, y, 5) > 0.96) rect(c, '#a8c8d8', px + 3, py + 6, 9, 4); // charco
      break;
    case Terrain.Boulder: {
      const wet = SIDES.some(([dx, dy]) => is(dx, dy, Terrain.WetSand));
      rect(c, base(wet ? Terrain.WetSand : Terrain.Sand), px, py, TILE, TILE);
      speckles(c, wet ? '#c4a070' : '#dcc484', x, y, px, py, 3);
      const s = Math.floor(hash(x, y, 50) * 3); // cada roca, un poco distinta
      rect(c, 'rgba(60,48,40,.3)', px + 1, py + 12, 15, 3);
      rect(c, '#5c5658', px + 1, py + 4 + s, 14, 10 - s);
      rect(c, '#5c5658', px + 3, py + 2 + s, 9 + s, 12 - s);
      rect(c, '#8c8484', px + 2, py + 5 + s, 11, 7 - s);
      rect(c, '#8c8484', px + 4, py + 3 + s, 7, 4);
      rect(c, '#b8b0a8', px + 4, py + 4 + s, 5, 2);
      rect(c, '#6c7c50', px + 9, py + 10, 4, 2); // algas
      break;
    }
    case Terrain.Rock:
      rect(c, '#c4bcb0', px + 1, py + 1, 9, 6);
      rect(c, '#847c78', px + 10, py + 3, 5, 9);
      rect(c, '#b4aca0', px + 2, py + 9, 7, 5);
      rect(c, '#746c6c', px + 1, py + 14, 14, 2);
      break;
    case Terrain.Meadow:
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++) {
          const [mx, my] = [px + i * 8, py + j * 8];
          rect(c, '#58a848', mx + 1, my + 4, 6, 3);
          rect(c, '#58a848', mx, my + 2, 1, 4);
          rect(c, '#58a848', mx + 7, my + 2, 1, 4);
          rect(c, '#b4e480', mx + 3, my + 1, 1, 4);
        }
      break;
    case Terrain.Scrub:
      if (hash(x, y, 6) > 0.3) {
        rect(c, '#2c7040', px + 2, py + 5, 12, 9);
        rect(c, '#2c7040', px + 4, py + 3, 8, 12);
        rect(c, '#4c9c50', px + 4, py + 5, 7, 6);
        rect(c, '#80c464', px + 5, py + 5, 3, 2);
        if (hash(x, y, 7) > 0.7) rect(c, '#f8d040', px + 9, py + 8, 2, 2); // tojo en flor
      }
      break;
    case Terrain.Pool:
      rect(c, '#a0e8f8', px + 3 + frame * 2, py + 5, 5, 1);
      rect(c, '#a0e8f8', px + 8 - frame, py + 11, 4, 1);
      if (!is(0, -1, t)) rect(c, '#f0f0f0', px, py, TILE, 3);
      if (!is(0, 1, t)) rect(c, '#f0f0f0', px, py + 13, TILE, 3);
      if (!is(-1, 0, t)) rect(c, '#f0f0f0', px, py, 3, TILE);
      if (!is(1, 0, t)) rect(c, '#f0f0f0', px + 13, py, 3, TILE);
      break;
    case Terrain.Cemetery:
      if (x % 2 === 0 && y % 2 === 0) {
        rect(c, '#808890', px + 4, py + 4, 8, 11);
        rect(c, '#c8d0d4', px + 5, py + 3, 6, 10);
        rect(c, '#808890', px + 7, py + 5, 2, 6);
        rect(c, '#808890', px + 6, py + 6, 4, 2);
      }
      break;
    case Terrain.Asphalt:
      speckles(c, '#9c9ca8', x, y, px, py, 2);
      break;
    case Terrain.Path:
      speckles(c, '#c09858', x, y, px, py, 3);
      break;
    case Terrain.Paved:
      rect(c, '#c8b898', px, py + 7, TILE, 1);
      rect(c, '#c8b898', px, py + 15, TILE, 1);
      rect(c, '#c8b898', px + 4, py, 1, 7);
      rect(c, '#c8b898', px + 12, py + 8, 1, 7);
      break;
    case Terrain.Square:
      rect(c, '#dcc8ac', px, py + 15, TILE, 1);
      rect(c, '#dcc8ac', px + 15, py, 1, TILE);
      if ((x + y) % 2) rect(c, '#e4d0b4', px, py, 15, 15);
      break;
    case Terrain.Steps:
      for (let i = 0; i < 4; i++) {
        rect(c, '#e8e0d8', px, py + i * 4, TILE, 2);
        rect(c, '#988c88', px, py + i * 4 + 3, TILE, 1);
      }
      break;
    case Terrain.Parking:
      if (x % 2 === 0) rect(c, '#d8d8e0', px, py, 1, TILE);
      break;
  }
}


/**
 * Las líneas en diagonal salen escalonadas en la cuadrícula. Si dos lados contiguos de una celda
 * tocan un terreno de capa superior, esa esquina se rellena con él en triángulo.
 */
function corner(w: WorldMap, x: number, y: number): { dx: number; dy: number; fill: Terrain } | null {
  const layer = LAYER[w.terrain(x, y)];
  let found = null;
  for (const dy of [-1, 1])
    for (const dx of [-1, 1]) {
      const v = w.terrain(x, y + dy);
      if (LAYER[v] <= layer || LAYER[v] !== LAYER[w.terrain(x + dx, y)]) continue;
      if (found) return null; // hueco estrecho: mejor dejarlo recto
      found = { dx, dy, fill: v };
    }
  return found;
}

/** La isleta lleva su propio bordillo: para los bordes entre terrenos cuenta como calle. */
const isPaving = (t: Terrain) => isStreet(t) || t === Terrain.Island;

/** Bordillos, orillas y esquinas entre terrenos distintos. */
function edges(c: Ctx, w: WorldMap, t: Terrain, x: number, y: number, px: number, py: number, frame: number) {
  for (const [dx, dy] of SIDES) {
    const n = w.terrain(x + dx, y + dy);
    const strip = (color: string, depth: number, thick: number) => {
      if (dy) rect(c, color, px, dy < 0 ? py + depth : py + TILE - depth - thick, TILE, thick);
      else rect(c, color, dx < 0 ? px + depth : px + TILE - depth - thick, py, thick, TILE);
    };
    // Si el vecino continúa este terreno en triángulo, el borde lo dibuja él.
    const cut = LAYER[n] < LAYER[t] ? corner(w, x + dx, y + dy) : null;
    if (cut && (dx ? cut.dx === -dx : cut.dy === -dy)) continue;
    if (t === Terrain.Sea && n !== Terrain.Sea) {
      strip('#a8d8f8', 0, 4 + frame);
      strip('#f8f8f8', 1 + frame, 2);
    } else if (isPaving(t) && !isPaving(n)) {
      strip('#8c8478', 0, 1);
      strip('#f4ecdc', 1, 1);
    } else if (LAYER[t] === 4 && LAYER[n] < 4) strip('#60a048', 0, 2);
  }
  const cut = corner(w, x, y);
  if (!cut) return;
  const { dx, dy, fill } = cut;
  const border: [string, number][] =
    t === Terrain.Sea
      ? [['#a8d8f8', 4 + frame], ['#f8f8f8', 2 + frame]]
      : isPaving(fill) && !isPaving(t)
        ? [['#8c8478', 1], ['#f4ecdc', 0]]
        : LAYER[fill] === 4
          ? [['#60a048', 0]]
          : [];
  for (let i = 0; i < TILE; i++) {
    const row = (color: string, length: number) => {
      const len = Math.min(TILE, Math.max(0, length));
      rect(c, color, dx < 0 ? px : px + TILE - len, dy < 0 ? py + i : py + 15 - i, len, 1);
    };
    for (const [color, extra] of border) row(color, TILE - i + extra);
    row(base(fill), TILE - i - (border.length ? 2 : 0));
  }
}

function wall(c: Ctx, w: WorldMap, x: number, y: number, px: number, py: number) {
  const joins = (dx: number, dy: number) => w.terrain(x + dx, y + dy) === Terrain.Wall;
  if (joins(0, -1)) rect(c, '#b8b0a4', px + 4, py, 8, 8);
  if (joins(0, 1)) rect(c, '#b8b0a4', px + 4, py + 6, 8, 10);
  const x0 = joins(-1, 0) ? 0 : 3;
  const x1 = joins(1, 0) ? 16 : 13;
  rect(c, '#d4ccc0', px + x0, py + 3, x1 - x0, 4);
  rect(c, '#a09488', px + x0, py + 7, x1 - x0, 6);
  rect(c, '#786c68', px + x0, py + 13, x1 - x0, 1);
  rect(c, '#887c74', px + 5, py + 8, 1, 4);
  rect(c, '#887c74', px + 10, py + 8, 1, 4);
}

/** Parterre dibujado píxel a píxel, para que la curva salga limpia. */
function islands(c: Ctx, w: WorldMap, x: number, y: number, px: number, py: number) {
  for (const i of w.data.islands) {
    if (Math.hypot(x + 0.5 - i.x, y + 0.5 - i.y) > i.length + 1) continue;
    const dot = 1 / TILE;
    c.save();
    c.beginPath();
    for (let v = 0; v < TILE; v++)
      for (let u = 0; u < TILE; u++) {
        const [mx, my] = [x + (u + 0.5) * dot, y + (v + 0.5) * dot];
        if (!insideIsland(i, mx, my)) continue;
        if (insideIsland(i, mx, my, 3 * dot)) c.rect(px + u, py + v, 1, 1);
        else rect(c, insideIsland(i, mx, my, dot) ? '#f4ecdc' : '#8c8478', px + u, py + v, 1, 1);
      }
    c.clip();
    grass(c, x, y, px, py);
    c.restore();
    // El árbol, en la parte ancha
    c.save();
    c.beginPath();
    c.rect(px, py, TILE, TILE);
    c.clip();
    tree(c, px + Math.round((i.x - 1 - x) * TILE), py + Math.round((i.y - 1 - y) * TILE), 32);
    c.restore();
  }
}

// ---------- Edificios ----------

type Palette = { roof: string; light: string; dark: string; wall: string; shade: string };
const TILES_ROOF = { roof: '#d8683c', light: '#f09058', dark: '#a84428' };
const HOUSES: Palette[] = [
  { ...TILES_ROOF, wall: '#f8f4e8', shade: '#d0c8b8' },
  { roof: '#c8583c', light: '#e07c50', dark: '#983828', wall: '#f8e4b0', shade: '#d4b880' },
  { roof: '#e07848', light: '#f8a068', dark: '#b05030', wall: '#f0d0b8', shade: '#c8a088' },
  { roof: '#b85040', light: '#d87458', dark: '#883430', wall: '#d8e4ec', shade: '#a8b8c8' },
];
const SLATES: Palette[] = [
  { roof: '#707c8c', light: '#8c98a8', dark: '#4c5668', wall: '#f8f4e8', shade: '#d0c8b8' },
  { roof: '#788088', light: '#949ca4', dark: '#525a64', wall: '#f8e8c8', shade: '#d4bc94' },
];
const STONE = { wall: '#d8c8a0', shade: '#a89470' };
const SPECIAL: Partial<Record<BuildingKind, Palette>> = {
  convent: { roof: '#c06040', light: '#d88458', dark: '#8c4030', ...STONE },
  hotel: { ...TILES_ROOF, wall: '#f8d888', shade: '#d0a858' },
};

function building(c: Ctx, w: WorldMap, index: number, x: number, y: number, px: number, py: number) {
  const b = w.data.buildings[index];
  if (b.kind === 'church') {
    c.save();
    c.beginPath();
    c.rect(px, py, TILE, TILE);
    c.clip();
    drawChurch(c, b, px - (x - b.x) * TILE, py - (y - b.y) * TILE, TILE);
    c.restore();
    return;
  }
  const p = SPECIAL[b.kind] ?? (b.roof === 'slate' ? SLATES[b.id % SLATES.length] : HOUSES[b.id % HOUSES.length]);
  const same = (dx: number, dy: number) => w.buildingIndex(x + dx, y + dy) === index;

  // Tramo vertical de esta columna: abajo la fachada que mira al sur, encima el tejado.
  let below = 0;
  while (same(0, below + 1)) below++;
  let above = 0;
  while (same(0, -above - 1)) above++;
  const length = above + below + 1;
  const stories = b.kind === 'convent' ? 3 : b.kind === 'shed' ? 1 : 2;
  const facade = Math.min(stories, Math.floor(length / 2));

  if (below < facade) {
    rect(c, p.wall, px, py, TILE, TILE);
    if (below === facade - 1) rect(c, p.shade, px, py, TILE, 3); // sombra del alero
    const atGround = below === 0;
    const door = doorOf(b);
    if (atGround && y === door.y && x === door.x && b.kind !== 'shed') {
      const tall = b.kind === 'convent';
      rect(c, '#583828', px + 2, py + (tall ? 0 : 2), 12, tall ? 16 : 14);
      rect(c, '#986040', px + 4, py + (tall ? 2 : 4), 8, 12);
      rect(c, '#f8d860', px + 10, py + 9, 1, 2);
    } else if ((x - b.x) % 2 === 1 || b.kind === 'shed') {
      rect(c, '#506078', px + 3, py + 4, 10, 8);
      rect(c, '#90d0f0', px + 4, py + 5, 8, 6);
      rect(c, '#e0f8ff', px + 5, py + 5, 2, 4);
      rect(c, '#506078', px + 8, py + 5, 1, 6);
      rect(c, p.shade, px + 2, py + 12, 12, 1);
    }
    if (atGround) rect(c, '#887870', px, py + 13, TILE, 3);
    if (!same(-1, 0)) rect(c, p.shade, px, py, 1, TILE);
    if (!same(1, 0)) rect(c, p.shade, px + 14, py, 2, TILE);
    return;
  }

  const roofLength = length - facade;
  const ridge = Math.floor((roofLength - 1) / 2);
  rect(c, above <= ridge ? p.light : p.roof, px, py, TILE, TILE);
  for (let i = 0; i < 4; i++) {
    rect(c, above <= ridge ? p.roof : p.dark, px + i * 4 + 3, py, 1, TILE);
    rect(c, above <= ridge ? p.roof : p.dark, px + i * 4, py + 7 + (i % 2) * 6, 3, 1);
  }
  if (above === ridge && roofLength > 1) {
    rect(c, p.dark, px, py + 13, TILE, 3);
    rect(c, p.light, px, py + 12, TILE, 1);
  }
  if (!same(0, -1)) rect(c, p.dark, px, py, TILE, 2);
  if (below === facade) rect(c, p.dark, px, py + 13, TILE, 3);
  if (!same(-1, 0)) rect(c, p.dark, px, py, 2, TILE);
  if (!same(1, 0)) rect(c, p.dark, px + 14, py, 2, TILE);
}

// ---------- Celda completa ----------

export function drawCell(c: Ctx, w: WorldMap, x: number, y: number, px: number, py: number, frame: number) {
  const t = w.terrain(x, y);
  ground(c, w, t, x, y, px, py, frame);
  edges(c, w, t, x, y, px, py, frame);
  if (t === Terrain.Wall) wall(c, w, x, y, px, py);
  islands(c, w, x, y, px, py);

  const index = w.buildingIndex(x, y);
  if (index >= 0) return building(c, w, index, x, y, px, py);

  if (t === Terrain.Wood) {
    const [bx, by] = [x & ~1, y & ~1];
    const whole = [[0, 0], [1, 0], [0, 1], [1, 1]].every(
      ([dx, dy]) => w.terrain(bx + dx, by + dy) === Terrain.Wood && w.buildingIndex(bx + dx, by + dy) < 0,
    );
    if (!whole) tree(c, px, py, 16);
    else {
      c.save();
      c.beginPath();
      c.rect(px, py, TILE, TILE);
      c.clip();
      tree(c, px - (x - bx) * TILE, py - (y - by) * TILE, 32);
      c.restore();
    }
  }
  // Sombra que proyecta un edificio hacia el este.
  if (w.buildingIndex(x - 1, y) >= 0) rect(c, 'rgba(40,40,72,.22)', px, py, 5, TILE);
}

export const isAnimated = (t: Terrain) => t === Terrain.Sea || t === Terrain.Pool;
