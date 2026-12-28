/**
 * Lee la ortofoto aérea del PNOA (IGN) y guarda en data/ortho.json dónde hay árboles y arbustos,
 * y de qué color es cada tejado. La imagen no se guarda.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import jpeg from 'jpeg-js';
import { config } from './config.ts';

const MARGIN = 0.0004; // grados extra: al enderezar las calles, el borde del mapa se desplaza
const METERS_PER_PIXEL = 0.25;
const bounds = {
  south: config.bounds.south - MARGIN,
  west: config.bounds.west - MARGIN,
  north: config.bounds.north + MARGIN,
  east: config.bounds.east + MARGIN,
};
const perLon = 111_320 * Math.cos((((bounds.south + bounds.north) / 2) * Math.PI) / 180);
const width = Math.round(((bounds.east - bounds.west) * perLon) / METERS_PER_PIXEL);
const height = Math.round(((bounds.north - bounds.south) * 111_132) / METERS_PER_PIXEL);
if (Math.max(width, height) > 4000) throw new Error('Zona demasiado grande para una sola imagen: hay que pedirla por partes');

const query = new URLSearchParams({
  SERVICE: 'WMS', VERSION: '1.3.0', REQUEST: 'GetMap', LAYERS: 'OI.OrthoimageCoverage', STYLES: '', CRS: 'CRS:84',
  BBOX: [bounds.west, bounds.south, bounds.east, bounds.north].join(','),
  WIDTH: String(width), HEIGHT: String(height), FORMAT: 'image/jpeg',
});
const res = await fetch(`https://www.ign.es/wms-inspire/pnoa-ma?${query}`, { signal: AbortSignal.timeout(60_000) });
if (!res.ok || !res.headers.get('content-type')?.includes('jpeg')) throw new Error(`IGN: HTTP ${res.status} ${await res.text()}`);
const { data } = jpeg.decode(Buffer.from(await res.arrayBuffer()), { useTArray: true, maxMemoryUsageInMB: 1024 });

// ---------- Vegetación ----------

/** Celdas del tamaño de un tile. */
const CELL = Math.round(config.metersPerTile / METERS_PER_PIXEL);
const columns = Math.floor(width / CELL);
const rows = Math.floor(height / CELL);

/** Las copas son verdes, oscuras y con textura; el césped es claro y liso; las sombras tiran a azul. */
function look(cx: number, cy: number): { canopy: boolean; dark: boolean; rock: boolean } {
  const half = CELL; // mira el doble de la celda, para no depender de un píxel suelto
  const [mx, my] = [(cx + 0.5) * CELL, (cy + 0.5) * CELL];
  let n = 0;
  let green = 0;
  let sum = 0;
  let squares = 0;
  let gloomy = 0;
  for (let y = Math.max(0, my - half); y < Math.min(height, my + half); y++)
    for (let x = Math.max(0, mx - half); x < Math.min(width, mx + half); x++) {
      const i = (y * width + x) * 4;
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
      const light = (r + g + b) / 3;
      n++;
      sum += light;
      squares += light * light;
      if (light < 95) gloomy++;
      if (g > r + 12 && g > b - 4 && light > 35 && light < 135) green++;
    }
  const mean = sum / n;
  const texture = Math.sqrt(Math.max(0, squares / n - mean * mean));
  const leafy = green / n > 0.33;
  return { canopy: leafy && ((mean < 112 && texture > 11) || (mean < 130 && texture > 20)), dark: mean < 105, rock: gloomy / n > 0.35 };
}

const cells = Array.from({ length: rows }, (_, y) => Array.from({ length: columns }, (_, x) => look(x, y)));
const DISC = [-2, -1, 0, 1, 2].flatMap((dy) => [-2, -1, 0, 1, 2].map((dx) => [dx, dy])).filter(([x, y]) => x * x + y * y <= 5);
type Mask = boolean[][];
const around = (mask: Mask, x: number, y: number) => DISC.filter(([dx, dy]) => mask[y + dy]?.[x + dx]).length;

// Los huecos en sombra dentro de una copa también son copa.
const seen: Mask = cells.map((row) => row.map((c) => c.canopy));
const canopy: Mask = cells.map((row, y) => row.map((c, x) => c.canopy || (c.dark && around(seen, x, y) >= DISC.length * 0.5)));
/** T: árbol; b: seto o arbusto suelto; r: algo oscuro, que en la playa es una roca. */
const vegetation = canopy.map((row, y) =>
  row.map((on, x) => (!on ? (cells[y][x].rock ? 'r' : '.') : around(canopy, x, y) >= DISC.length * 0.5 ? 'T' : 'b')).join(''),
);

// ---------- Tejados ----------

type Element = { type: string; id: number; lat: number; lon: number; nodes: number[]; tags?: Record<string, string> };
const osm = (JSON.parse(readFileSync(new URL('../data/osm.json', import.meta.url), 'utf8')) as { elements: Element[] }).elements;
const nodes = new Map(osm.filter((e) => e.type === 'node').map((e) => [e.id, e]));
const roofs: Record<string, 'tile' | 'slate'> = {};
const median = (v: number[]) => v.sort((a, b) => a - b)[Math.floor(v.length / 2)];
for (const e of osm) {
  if (e.type !== 'way' || !e.tags?.building) continue;
  const ring = e.nodes.map((id) => {
    const n = nodes.get(id)!;
    return [((n.lon - bounds.west) * perLon) / METERS_PER_PIXEL, ((bounds.north - n.lat) * 111_132) / METERS_PER_PIXEL];
  });
  const xs = ring.map((p) => p[0]);
  const ys = ring.map((p) => p[1]);
  if (Math.min(...xs) < 0 || Math.min(...ys) < 0 || Math.max(...xs) >= width || Math.max(...ys) >= height) continue;
  const warmth: number[] = [];
  for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++)
    for (let x = Math.floor(Math.min(...xs)); x < Math.max(...xs); x++) {
      let inside = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++)
        if (ring[i][1] > y !== ring[j][1] > y &&
            x < ((ring[j][0] - ring[i][0]) * (y - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) inside = !inside;
      const i = (y * width + x) * 4;
      if (inside) warmth.push(data[i] / (data[i + 2] + 1));
    }
  if (warmth.length) roofs[e.id] = median(warmth) > 1.08 ? 'tile' : 'slate';
}

writeFileSync(
  new URL('../data/ortho.json', import.meta.url),
  `${JSON.stringify({ attribution: 'Ortofoto PNOA, CC BY 4.0 scne.es', bounds, metersPerCell: CELL * METERS_PER_PIXEL, roofs }).slice(0, -1)},\n"vegetation":[\n${vegetation.map((r) => `  "${r}"`).join(',\n')}\n]}\n`,
);
const count = (t: string) => vegetation.join('').split(t).length - 1;
const slate = Object.values(roofs).filter((r) => r === 'slate').length;
console.log(`${width}×${height} px; celdas de árbol: ${count('T')}, de arbusto: ${count('b')}; tejados: ${Object.keys(roofs).length}, grises: ${slate}`);
