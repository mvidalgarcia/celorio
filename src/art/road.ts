/** White lines painted on the roads, worked out from the width of the asphalt around each tile. */
import { Terrain, type WorldMap } from '../core/map.ts';

const PAINT = '#e8e8ec';
/** Longest stretch of asphalt to look at. */
const FAR = 12;

/** Tiles of asphalt before and after this one, in one direction. */
function run(w: WorldMap, x: number, y: number, dx: number, dy: number) {
  const reach = (way: number) => {
    let n = 0;
    while (n < FAR && w.inside(x + dx * way * (n + 1), y + dy * way * (n + 1)) && w.terrain(x + dx * way * (n + 1), y + dy * way * (n + 1)) === Terrain.Asphalt) n++;
    return n;
  };
  const [before, after] = [reach(-1), reach(1)];
  return { before, size: before + after + 1 };
}

export function roadMarkings(c: CanvasRenderingContext2D, w: WorldMap, x: number, y: number, px: number, py: number, tile: number) {
  const zebra = w.data.crossings.find((z) => x >= z.x && x < z.x + z.wide && y >= z.y && y < z.y + z.high);
  c.fillStyle = PAINT;
  if (zebra) {
    // Bars along the traffic, two per tile
    for (const at of [2, 10])
      if (zebra.wide > zebra.high) c.fillRect(px + at, y === zebra.y ? py + 3 : py, 4, tile - 3);
      else c.fillRect(x === zebra.x ? px + 3 : px, py + at, tile - 3, 4);
    return;
  }
  const [across, along] = [run(w, x, y, 1, 0), run(w, x, y, 0, 1)];
  // Diagonal stretches are as wide as they are high; the dashes go from corner to corner
  if (across.size === 5 && along.size === 5 && across.before === 2 && along.before === 2 && x % 4 < 2) {
    const down = w.terrain(x - 2, y - 2) === Terrain.Asphalt && w.terrain(x + 2, y + 2) === Terrain.Asphalt;
    for (let i = 0; i < tile; i++) c.fillRect(px + (down ? i : tile - 1 - i), py + i, 2, 1);
    return;
  }
  const upright = across.size < along.size;
  const { before, size } = upright ? across : along;
  const length = (upright ? along : across).size;
  if (size < 3 || size > 4 || length < FAR) return;
  const near = w.data.crossings.some((z) =>
    upright ? x >= z.x && x < z.x + z.wide && y >= z.y - 1 && y <= z.y + z.high : y >= z.y && y < z.y + z.high && x >= z.x - 1 && x <= z.x + z.wide);
  const line = (at: number, wide: number, from: number, to: number) =>
    upright ? c.fillRect(px + at, py + from, wide, to - from) : c.fillRect(px + from, py + at, to - from, wide);
  // Dashes along the centre: between two tiles on main roads, in the middle of one on the others
  const beat = (upright ? y : x) % 4;
  if (!near && beat < 2) {
    const [from, to] = [beat === 0 ? 4 : 0, beat === 0 ? tile : 12];
    if (size === 3 && before === 1) line(tile / 2 - 1, 2, from, to);
    if (size === 4 && before === 1) line(tile - 1, 1, from, to);
    if (size === 4 && before === 2) line(0, 1, from, to);
  }
  // Only main roads have a line along each edge
  if (size === 4 && before === 0) line(3, 1, 0, tile);
  if (size === 4 && before === 3) line(tile - 4, 1, 0, tile);
}
