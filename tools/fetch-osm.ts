/** Downloads the area in config.ts from OpenStreetMap and keeps only what is needed in data/osm.json. */
import { writeFileSync } from 'node:fs';
import { config } from './config.ts';

type Element = {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  nodes?: number[];
  members?: { type: string; ref: number; role: string }[];
  tags?: Record<string, string>;
};

const API = 'https://api.openstreetmap.org/api/0.6';
const MARGIN = 0.0008; // extra degrees, so whatever crosses the edge comes out right
const USEFUL = ['building', 'natural', 'highway', 'landuse', 'leisure', 'barrier'];

async function get(path: string): Promise<Element[]> {
  const request = () =>
    fetch(`${API}/${path}`, {
      headers: { Accept: 'application/json', 'User-Agent': 'osm-tile-builder/1.0' },
      signal: AbortSignal.timeout(30_000),
    });
  let res = await request();
  // The server is run by the community: if it asks us to wait, we wait as long as it says.
  for (let i = 0; res.status === 429 && i < 3; i++) {
    const seconds = Number(res.headers.get('retry-after')) || 30;
    console.log(`OSM asks to wait ${seconds} s`);
    await new Promise((r) => setTimeout(r, seconds * 1000));
    res = await request();
  }
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return ((await res.json()) as { elements: Element[] }).elements;
}

const isUseful = (e: Element) =>
  !!e.tags && (USEFUL.some((k) => k in e.tags!) || e.tags.amenity === 'parking');
const isArea = (e: Element) =>
  e.type === 'relation' &&
  e.tags?.type === 'multipolygon' &&
  isUseful(e) &&
  !['bay', 'peninsula'].includes(e.tags.natural ?? '');

const { south, west, north, east } = config.bounds;
const bbox = [west - MARGIN, south - MARGIN, east + MARGIN, north + MARGIN].map((n) => n.toFixed(6));
const all = new Map<string, Element>();
const add = (list: Element[]) => list.forEach((e) => all.set(`${e.type}/${e.id}`, e));

add(await get(`map.json?bbox=${bbox.join(',')}`));
// Downloading by area cuts relations short: fetch incomplete ones whole to close their polygons.
const areas = [...all.values()].filter(isArea);
for (const r of areas) {
  if (r.members!.every((m) => m.type !== 'way' || all.has(`way/${m.ref}`))) continue;
  console.log(`Completing relation ${r.id}`);
  add(await get(`relation/${r.id}/full.json`));
  await new Promise((done) => setTimeout(done, 1000));
}

const relations = areas.map((r) => all.get(`relation/${r.id}`)!);
const memberIds = new Set(relations.flatMap((r) => r.members!.map((m) => m.ref)));
const ways = [...all.values()].filter((e) => e.type === 'way' && (isUseful(e) || memberIds.has(e.id)));
const nodeIds = new Set(ways.flatMap((w) => w.nodes!));
const nodes = [...all.values()].filter(
  (e) => e.type === 'node' && (nodeIds.has(e.id) || e.tags?.natural === 'tree'),
);

const byId = (a: Element, b: Element) => a.id - b.id;
// No authors or dates: just geometry and tags.
const lines = [
  ...nodes.sort(byId).map(({ type, id, lat, lon, tags }) => ({ type, id, lat, lon, tags })),
  ...ways.sort(byId).map(({ type, id, nodes, tags }) => ({ type, id, nodes, tags })),
  ...relations.sort(byId).map(({ type, id, members, tags }) => ({ type, id, members, tags })),
].map((e) => JSON.stringify(e));

writeFileSync(
  new URL('../data/osm.json', import.meta.url),
  `{"attribution":"© OpenStreetMap contributors","license":"ODbL 1.0","elements":[\n${lines.join(',\n')}\n]}\n`,
);
console.log(`${nodes.length} nodes, ${ways.length} ways, ${relations.length} relations`);
