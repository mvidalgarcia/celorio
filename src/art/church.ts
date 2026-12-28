/** Iglesia: nave alargada con ventanales en arco y torre campanario en el extremo oeste. */
import type { Building } from '../core/map.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  line: '#584840', wall: '#f8f0dc', shade: '#dccca8', stone: '#c0a478', stoneDark: '#94785c', stoneLight: '#dcc498',
  roof: '#b85040', roofLight: '#d87458', roofDark: '#843430', glass: '#4868b8', glassLight: '#90c8f0', glassWarm: '#f0b848',
  hollow: '#383048', bell: '#e0a830', bellLight: '#f8dc70', door: '#784828', doorDark: '#4c2c20', cross: '#f8f8f0',
};

/** Dibuja el edificio entero con su esquina superior izquierda en (ox, oy). */
export function drawChurch(c: Ctx, b: Building, ox: number, oy: number, tile: number) {
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, w, h);
  };
  /** Hueco en medio punto. */
  const arch = (color: string, x: number, y: number, w: number, h: number) => {
    const radius = w / 2;
    for (let i = 0; i < radius; i++) {
      const half = Math.round(Math.sqrt(radius ** 2 - (radius - i - 0.5) ** 2));
      r(color, x + radius - half, y + i, half * 2, 1);
    }
    r(color, x, y + radius, w, h - radius);
  };

  const width = b.rows[0].length * tile;
  const height = b.rows.length * tile;
  // La torre es lo que sobresale hacia el sur; si no sobresale nada, seis tiles.
  const step = b.rows.at(-1)!.trimEnd().length;
  const towerTiles = step >= 4 && step <= 9 ? step : Math.min(6, Math.floor(b.rows[0].length / 2));
  const tower = towerTiles * tile;

  // ---- Nave ----
  const east = b.rows.findLastIndex((row) => row.trimEnd().length > towerTiles + 2);
  const bottom = (east + 1) * tile;
  const eaves = bottom - 3 * tile;
  const ridge = Math.round(eaves * 0.45);
  r(C.roofLight, tower, 0, width - tower, ridge);
  r(C.roof, tower, ridge, width - tower, eaves - ridge);
  for (let y = 7; y < eaves; y += 8)
    for (let x = tower + ((y >> 3) % 2) * 4; x < width; x += 8) r(y < ridge ? C.roof : C.roofDark, x, y, 5, 1);
  r(C.roofDark, tower, ridge - 1, width - tower, 3);
  r(C.roofLight, tower, ridge - 2, width - tower, 1);
  r(C.roofDark, tower, eaves - 3, width - tower, 3);
  r(C.roofDark, width - 2, 0, 2, eaves);
  // El borde del tejado sigue el contorno real por el norte.
  for (let x = towerTiles; x < b.rows[0].length; x++) {
    const top = b.rows.findIndex((row) => row[x] === '#');
    if (top >= 0) r(C.roofDark, x * tile, top * tile, tile, 2);
  }

  r(C.wall, tower, eaves, width - tower, bottom - eaves);
  r(C.shade, tower, eaves, width - tower, 4);
  r(C.stoneDark, tower, bottom - 5, width - tower, 5);
  r(C.stone, tower, bottom - 6, width - tower, 2);
  const bay = 3 * tile;
  for (let x = tower + tile; x + bay <= width; x += bay) {
    arch(C.stone, x + 6, eaves + 9, 20, 32);
    arch(C.glass, x + 9, eaves + 12, 14, 26);
    r(C.glassLight, x + 11, eaves + 18, 3, 8);
    r(C.glassWarm, x + 18, eaves + 26, 3, 8);
    r(C.stone, x + 15, eaves + 12, 2, 26);
    r(C.stone, x + 9, eaves + 24, 14, 2);
    r(C.stone, x + 34, eaves + 4, 8, bottom - eaves - 9); // contrafuerte
    r(C.stoneLight, x + 34, eaves + 4, 3, bottom - eaves - 9);
    r(C.stoneDark, x + 41, eaves + 4, 1, bottom - eaves - 9);
  }

  // ---- Torre ----
  const mid = tower / 2;
  const cap = 3 * tile;
  r(C.stone, 0, cap, tower, height - cap);
  for (let y = cap + 7; y < height; y += 8)
    for (let x = ((y >> 3) % 2) * 8; x < tower; x += 16) {
      r(C.stoneDark, x, y, 9, 1);
      r(C.stoneLight, x + 3, y - 5, 5, 1);
    }
  r(C.stoneLight, 0, cap, 5, height - cap);
  r(C.stoneDark, tower - 5, cap, 5, height - cap);
  r(C.line, 0, cap, 1, height - cap);
  r(C.line, tower - 1, cap, 1, height - cap);

  // Tejado a cuatro aguas, con hierba detrás, y cruz
  for (let y = 14; y < cap; y++) {
    const half = Math.round(((y - 13) / (cap - 14)) * mid);
    r(C.roofLight, mid - half, y, half, 1);
    r(C.roofDark, mid, y, half, 1);
    if (y % 6 === 0) r(C.roof, mid - half, y, half * 2, 1);
  }
  r(C.line, mid - 3, 0, 6, 17);
  r(C.line, mid - 7, 3, 14, 6);
  r(C.cross, mid - 1, 1, 2, 15);
  r(C.cross, mid - 5, 5, 10, 2);

  // Campanas
  r(C.stoneLight, 0, cap, tower, 4);
  r(C.stoneDark, 0, cap + 4, tower, 2);
  for (const x of [mid - 32, mid + 8]) {
    arch(C.stoneLight, x - 2, cap + 12, 28, 40);
    arch(C.hollow, x, cap + 14, 24, 38);
    r(C.line, x + 11, cap + 18, 2, 6);
    arch(C.bell, x + 6, cap + 23, 12, 14);
    r(C.bell, x + 4, cap + 36, 16, 4);
    r(C.bellLight, x + 8, cap + 27, 2, 9);
    r(C.line, x + 11, cap + 40, 2, 3);
  }
  r(C.stoneLight, 0, cap + 56, tower, 3);
  r(C.stoneDark, 0, cap + 59, tower, 2);

  // Portón
  arch(C.stoneLight, mid - 21, height - 58, 42, 58);
  arch(C.stoneDark, mid - 18, height - 55, 36, 55);
  arch(C.doorDark, mid - 15, height - 51, 30, 51);
  arch(C.door, mid - 13, height - 49, 26, 49);
  r(C.doorDark, mid - 1, height - 49, 2, 49);
  r(C.bellLight, mid - 5, height - 22, 2, 4);
  r(C.bellLight, mid + 3, height - 22, 2, 4);
  r(C.stoneDark, 0, height - 3, mid - 21, 3);
  r(C.stoneDark, mid + 21, height - 3, mid - 21, 3);
}
