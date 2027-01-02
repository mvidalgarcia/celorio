/** Draws the map as original pixel art, cell by cell. */
import { drawBeachBar, drawTable } from './beachbar.ts';
import { drawRedHouse, drawYellowHouse } from './beachhouses.ts';
import { drawCancelas } from './cancelas.ts';
import { drawChalet } from './chalet.ts';
import { drawGarden } from './bulbgarden.ts';
import { roadMarkings } from './road.ts';
import { asphalt, bay, bricks, ironwork, mottle, pavement, square, track } from './street.ts';
import { DARK, drawChurchInside } from './churchinside.ts';
import { drawDiningRoom, drawSlats } from './diningroom.ts';
import { drawParkedCar } from './cars.ts';
import { drawTerraced } from './terraced.ts';
import { drawRotonda } from './rotonda.ts';
import { drawChurch } from './church.ts';
import { drawAwning, drawChiki, drawEastWall, drawWestWall } from './chiki.ts';
import { drawBarInside } from './barinside.ts';
import { drawMarketInside } from './marketinside.ts';
import { CONVENT_FRONT, drawConvent } from './convent.ts';
import { drawCourt, drawNorthGoal, drawSouthGoal } from './court.ts';
import { drawCross } from './cross.ts';
import { drawGardenWall, drawGate, drawHedgeWall, drawHedgeWallDown, drawStoneWall, drawWoodenGate, drawWoodenWicket } from './gardenwall.ts';
import { drawHogueraBase } from './hoguera.ts';
import { drawKeep } from './keep.ts';
import { drawKiosk } from './kiosk.ts';
import { drawMarket } from './market.ts';
import { drawBench, drawFrame, drawRubber, drawSpringer } from './playground.ts';
import { drawBlueRack, drawBoatRack, drawBollard, drawBuoy, drawConcrete, drawDavit, drawDinghy, drawHarbourHouse, drawSlip } from './port.ts';
import { BEND, bendAt } from '../core/bends.ts';
import { drawPumping } from './pumping.ts';
import { drawBarrier, drawNoEntry } from './barrier.ts';
import { drawHydrangea } from './hydrangea.ts';
import { drawPlanter, drawPortalFloor, drawSideWall } from './portal.ts';
import { drawRampart } from './rampart.ts';
import { drawRuin } from './ruin.ts';
import { drawBins, drawLitter, drawPoleBase, drawSeat, drawStopBase } from './furniture.ts';
import { drawCypress, drawFence, drawLayeredConifer } from './teardrop.ts';
import { drawIslet, drawRecycling } from './islet.ts';
import { drawLampBase, drawWicket } from './streetlamp.ts';
import { drawHotel } from './hotel.ts';
import { drawGardenHouse, drawGardenAnnex, drawIronFence, drawWell, drawPergola, drawFlowerBed, drawFlowerPot, drawCrops, drawBush, drawRedBush, drawWhiteBush, drawJuniper, drawGardenVan, drawEavesHouse, drawGreenFence, drawBrickWall, drawRuinWall, drawStonePineBase } from './gardener.ts';
import { drawIndiana, drawVillamar } from './indiana.ts';
import { drawCornerHouse, drawFruitTree, drawPlumTree, drawLemonTree, drawRedTree, drawSapling, drawNetting, drawLilacBush, drawRoseBed } from './cornerhouse.ts';
import { drawHouseCell } from './villagehouse.ts';
import { drawTwoTone } from './twotone.ts';
import { drawTallTreeBase } from './talltree.ts';
import { drawParasol, drawTabanu } from './tabanu.ts';
import { doorOf, insideIsland, isSand, isStreet, Terrain, type BuildingKind, type Island, type WorldMap } from '../core/map.ts';

export const TILE = 16;

type Ctx = CanvasRenderingContext2D;

/** Stable pseudo-random: the same cell always looks the same. */
function hash(x: number, y: number, salt = 0): number {
  let h = Math.imul(x + 7919, 374761393) ^ Math.imul(y + 104729, 668265263) ^ Math.imul(salt + 1, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function rect(c: Ctx, color: string, x: number, y: number, w: number, h: number) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}

/** Which base colour covers which when a corner is rounded: the higher number wins. */
const LAYER: Record<Terrain, number> = {
  '~': 0, ',': 1, '.': 2, R: 2, '=': 2, r: 3, g: 4, m: 4, b: 4, T: 4, h: 4, f: 4, w: 4, B: 4, H: 4, v: 4, '#': 4, '+': 4, x: 5, u: 5, o: 5, d: 6, Q: 7, K: 8, k: 8, A: 8, P: 8, s: 8, S: 8, Z: 8, i: 8, c: 8, q: 8, p: 8, W: 4, J: 4, 0: 8, _: 8,
};

function base(t: Terrain): string {
  switch (t) {
    case Terrain.Sea: return '#4a90e0';
    case Terrain.WetSand: return '#d8b888';
    case Terrain.Sand: return '#f4e0a4';
    case Terrain.Boulder:
    case Terrain.Railing: return '#f4e0a4';
    case Terrain.Rock: return '#a49c94';
    case Terrain.Pool: return '#58c8e8';
    case Terrain.Rubber: return '#7c4438';
    case Terrain.Pitch: return '#d08860';
    case Terrain.Island:
    case Terrain.Bulb:
    case Terrain.Asphalt: return '#a8a8b4';
    case Terrain.Concrete: return '#d4ccbc';
    case Terrain.Slip: return '#c8c0b0';
    case Terrain.Paved: return '#dccdb0';
    case Terrain.Pavement: return '#e4e0d4';
    case Terrain.Path: return '#d8b070';
    case Terrain.Steps:
    case Terrain.SideSteps: return '#c8c0b8';
    case Terrain.Square: return '#ecdcc4';
    case Terrain.SideParking:
    case Terrain.Parking: return '#94949f';
    default: return '#84d068';
  }
}

function grass(c: Ctx, x: number, y: number, px: number, py: number) {
  rect(c, '#84d068', px, py, TILE, TILE);
  mottle(c, x, y, px, py, TILE, '#7ac85e', '#8ed672', 7, 0.36);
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

/** Tree crown `size` pixels wide; a large tree is spread over 2×2 cells. */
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
      if (hash(x, y, 5) > 0.96) rect(c, '#a8c8d8', px + 3, py + 6, 9, 4); // puddle
      break;
    case Terrain.Boulder: {
      const wet = SIDES.some(([dx, dy]) => is(dx, dy, Terrain.WetSand));
      if (SIDES.some(([dx, dy]) => is(dx, dy, Terrain.Sea))) {
        rect(c, base(Terrain.Sea), px, py, TILE, TILE);
        water(c, x, y, px, py, frame);
      } else {
        rect(c, base(wet ? Terrain.WetSand : Terrain.Sand), px, py, TILE, TILE);
        speckles(c, wet ? '#c4a070' : '#dcc484', x, y, px, py, 3);
      }
      const s = Math.floor(hash(x, y, 50) * 3); // each rock slightly different
      rect(c, 'rgba(60,48,40,.3)', px + 1, py + 12, 15, 3);
      rect(c, '#5c5658', px + 1, py + 4 + s, 14, 10 - s);
      rect(c, '#5c5658', px + 3, py + 2 + s, 9 + s, 12 - s);
      rect(c, '#8c8484', px + 2, py + 5 + s, 11, 7 - s);
      rect(c, '#8c8484', px + 4, py + 3 + s, 7, 4);
      rect(c, '#b8b0a8', px + 4, py + 4 + s, 5, 2);
      rect(c, '#6c7c50', px + 9, py + 10, 4, 2); // seaweed
      break;
    }
    case Terrain.Railing:
      if (overSand(w, x, y)) speckles(c, '#dcc484', x, y, px, py, 3);
      else grass(c, x, y, px, py);
      break;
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
        if (hash(x, y, 7) > 0.7) rect(c, '#f8d040', px + 9, py + 8, 2, 2); // gorse in bloom
      }
      break;
    case Terrain.Hedge: {
      if (slant(w, x, y)) break;
      const x0 = is(-1, 0, t) ? 0 : 2;
      const x1 = is(1, 0, t) ? TILE : 14;
      const y0 = is(0, -1, t) ? 0 : 3;
      const y1 = is(0, 1, t) ? TILE : 14;
      rect(c, '#1c5038', px + x0, py + y0, x1 - x0, y1 - y0);
      rect(c, '#2c7848', px + x0, py + y0, x1 - x0 - (x1 < TILE ? 2 : 0), y1 - y0 - (y1 < TILE ? 5 : 0));
      for (let i = 0; i < 4; i++) rect(c, '#48a058', px + 3 + Math.floor(hash(x, y, i) * 8), py + 4 + ((i * 3) % 5) + (y1 === TILE ? i : 0), 3, 1);
      break;
    }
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
      asphalt(c, w, x, y, px, py, TILE);
      roadMarkings(c, w, x, y, px, py, TILE);
      ironwork(c, w, x, y, px, py, TILE);
      break;
    case Terrain.Pavement:
      pavement(c, x, y, px, py, TILE, (dx, dy) => is(dx, dy, Terrain.Asphalt) || is(dx, dy, Terrain.Parking));
      break;
    case Terrain.Concrete:
      drawConcrete(c, x, y, px, py, TILE, is(0, 1, Terrain.Sea));
      break;
    case Terrain.Slip: {
      let depth = 0;
      while (is(0, depth + 1, t)) depth++;
      drawSlip(c, x, px, py, TILE, depth);
      break;
    }
    case Terrain.Path:
      track(c, x, y, px, py, TILE);
      break;
    case Terrain.Paved:
      bricks(c, x, y, px, py, TILE);
      break;
    case Terrain.Square:
      square(c, x, y, px, py);
      break;
    case Terrain.Steps:
      for (let i = 0; i < 4; i++) {
        rect(c, '#e8e0d8', px, py + i * 4, TILE, 2);
        rect(c, '#988c88', px, py + i * 4 + 3, TILE, 1);
      }
      break;
    case Terrain.SideSteps:
      for (let i = 0; i < 4; i++) {
        rect(c, '#e8e0d8', px + i * 4, py, 2, TILE);
        rect(c, '#988c88', px + i * 4 + 3, py, 1, TILE);
      }
      break;
    case Terrain.Parking:
      bay(c, x, y, px, py, TILE);
      if (x % 2 === 0) rect(c, '#d8d8e0', px, py, 1, TILE);
      break;
    case Terrain.SideParking:
      bay(c, x, y, px, py, TILE);
      if (y % 2 === 0) rect(c, '#d8d8e0', px, py, TILE, 1);
      // Between two rows of cars parked nose to nose
      if (is(-1, 0, t) && is(-3, 0, t) && is(2, 0, t) && !is(-4, 0, t)) rect(c, '#d8d8e0', px, py, 1, TILE);
      break;
    case Terrain.Rubber:
      drawRubber(c, x, y, px, py, TILE);
      break;
    case Terrain.Pitch: {
      const court = w.data.courts.find((o) => x >= o.x && y >= o.y && x < o.x + o.wide && y < o.y + o.high);
      if (!court) break;
      c.save();
      c.beginPath();
      c.rect(px, py, TILE, TILE);
      c.clip();
      drawCourt(c, court, px - (x - court.x) * TILE, py - (y - court.y) * TILE, TILE);
      c.restore();
      break;
    }
  }
}


/**
 * Diagonal lines come out stepped on the grid. If two adjacent sides of a cell
 * touch a higher-layer terrain, that corner is filled with it as a triangle.
 */
export function corner(w: WorldMap, x: number, y: number): { dx: number; dy: number; fill: Terrain } | null {
  const layer = LAYER[w.terrain(x, y)];
  let found = null;
  for (const dy of [-1, 1])
    for (const dx of [-1, 1]) {
      const v = w.terrain(x, y + dy);
      if (LAYER[v] <= layer || LAYER[v] !== LAYER[w.terrain(x + dx, y)]) continue;
      if (v === Terrain.Boulder && w.terrain(x + dx, y) === Terrain.Boulder) continue; // loose rocks are not a patch of sand
      if (layer === 0 && (v === Terrain.Concrete || v === Terrain.Slip)) continue; // the quay has square corners
      if (w.terrain(x, y) === Terrain.GardenWall && v === Terrain.Paved) continue; // the pillar beside a way in
      if (found) return null; // narrow gap: better left straight
      found = { dx, dy, fill: v };
    }
  return found;
}

/** The island has its own kerb: for edges between terrains it counts as street. */
const isPaving = (t: Terrain) => isStreet(t) || t === Terrain.Island;

/** Kerbs, shores and corners between different terrains. */
function edges(c: Ctx, w: WorldMap, t: Terrain, x: number, y: number, px: number, py: number, frame: number) {
  for (const [dx, dy] of SIDES) {
    const n = w.terrain(x + dx, y + dy);
    const strip = (color: string, depth: number, thick: number) => {
      if (dy) rect(c, color, px, dy < 0 ? py + depth : py + TILE - depth - thick, TILE, thick);
      else rect(c, color, dx < 0 ? px + depth : px + TILE - depth - thick, py, thick, TILE);
    };
    // If the neighbour continues this terrain as a triangle, it draws the edge itself.
    const cut = LAYER[n] < LAYER[t] ? corner(w, x + dx, y + dy) : null;
    if (cut && (dx ? cut.dx === -dx : cut.dy === -dy)) continue;
    if (t === Terrain.Sea && n !== Terrain.Sea) {
      strip('#a8d8f8', 0, 4 + frame);
      strip('#f8f8f8', 1 + frame, 2);
    } else if (isPaving(t) && !isPaving(n)) {
      if (n === Terrain.Sea && dy > 0 && (t === Terrain.Concrete || t === Terrain.Slip)) continue; // they draw it themselves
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

function sideWall(c: Ctx, x: number, y: number, px: number, py: number, goesOn: boolean) {
  const long = goesOn ? TILE : 11;
  rect(c, 'rgba(40,40,72,.25)', px + 13, py, 3, TILE);
  rect(c, '#6c645c', px + 2, py, 11, TILE);
  const tones = ['#a8a094', '#c0b8a8', '#8c8478', '#b4aca0'];
  for (let dy = 0, i = 0; dy < long; dy += 5, i++) {
    const cut = 3 + Math.floor(hash(x, y * 4 + i) * 5);
    const tall = Math.min(dy < 10 ? 4 : 5, long - dy);
    rect(c, tones[Math.floor(hash(x, y * 4 + i, 1) * 4)], px + 3, py + dy, cut - 1, tall);
    rect(c, tones[Math.floor(hash(x, y * 4 + i, 2) * 4)], px + 3 + cut, py + dy, 9 - cut, tall);
  }
  rect(c, '#d4ccbc', px + 2, py, 1, long);
  if (hash(x, y, 3) > 0.5) rect(c, '#7c8450', px + 4 + Math.floor(hash(x, y, 4) * 5), py + 3, 4, 2);
  // Ivy that climbs over it
  if (hash(x, y >> 1, 5) > 0.75)
    for (let i = 0; i < 7; i++) {
      const [dx, dy] = [Math.floor(hash(x, y * 8 + i, 6) * 9), Math.floor(hash(x, y * 8 + i, 7) * 12)];
      rect(c, '#2c7040', px + dx, py + dy, 5, 4);
      rect(c, i % 2 ? '#4c9c50' : '#68b058', px + dx + 1, py + dy, 3, 2);
    }
}

/**
 * A wall or hedge beside a road that crosses the grid takes two tiles a row, one further along in each row. Gives the
 * first tile of the pair, or null if this is not such a stretch.
 */
function slant(w: WorldMap, x: number, y: number): { first: number; way: 1 | -1 } | null {
  const t = w.terrain(x, y);
  const pair = (u: number, v: number) => w.terrain(u, v) === t && w.terrain(u + 1, v) === t;
  const first = pair(x - 1, y) ? x - 1 : x;
  if (!pair(first, y) || ![-2, -1, 2, 3].some((dx) => w.terrain(first + dx, y) === Terrain.Asphalt)) return null;
  for (const way of [1, -1] as const) if (pair(first + way, y + 1) || pair(first - way, y - 1)) return { first, way };
  return null;
}

/** Draws it as a straight diagonal band, which stays inside its own tiles. */
function slanted(c: Ctx, { first, way }: { first: number; way: 1 | -1 }, t: Terrain, x: number, y: number, px: number, py: number) {
  for (let j = 0; j < TILE; j++)
    for (let i = 0; i < TILE; i++) {
      const across = (x - first) * TILE + i - (way > 0 ? j : TILE - 1 - j);
      if (across < 1 || across > 14) continue;
      let color: string;
      if (t === Terrain.Wall) color = across < 3 || across > 12 ? '#786c68' : across < 7 ? '#d4ccc0' : (j + across) % 6 ? '#a09488' : '#887c74';
      else color = across < 3 || across > 12 ? '#1c5038' : hash(x * TILE + i >> 1, y * TILE + j >> 1) > 0.75 ? '#60a854' : '#2c7848';
      rect(c, color, px + i, py + j, 1, 1);
    }
}

function wall(c: Ctx, w: WorldMap, x: number, y: number, px: number, py: number) {
  const joins = (dx: number, dy: number) => w.terrain(x + dx, y + dy) === Terrain.Wall;
  // From north to south, only its broad top of rough stone shows
  if ((joins(0, -1) || joins(0, 1)) && !joins(-1, 0) && !joins(1, 0)) return sideWall(c, x, y, px, py, joins(0, 1));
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

/** Posts with two rails between them. */
function fence(c: Ctx, w: WorldMap, x: number, y: number, px: number, py: number) {
  const joins = (dx: number) => w.terrain(x + dx, y) === Terrain.Fence;
  const [x0, x1] = [joins(-1) ? 0 : 6, joins(1) ? TILE : 10];
  rect(c, 'rgba(40,40,72,.22)', px + x0, py + 13, x1 - x0, 2);
  for (const bar of [4, 9]) {
    rect(c, '#4c3424', px + x0, py + bar, x1 - x0, 3);
    rect(c, '#8c6440', px + x0, py + bar, x1 - x0, 1);
  }
  if (x % 2 && joins(-1) && joins(1)) return;
  rect(c, '#4c3424', px + 5, py + 1, 5, 13);
  rect(c, '#785438', px + 6, py + 1, 3, 12);
  rect(c, '#a07850', px + 6, py + 1, 1, 12);
}

/** Is there beach below this stretch of railing, or grass? */
const overSand = (w: WorldMap, x: number, y: number) =>
  [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => isSand(w.terrain(x + dx, y + dy))));

/** Railing on the edge of the wall that holds the promenade. */
function railing(c: Ctx, w: WorldMap, x: number, y: number, px: number, py: number) {
  const joins = (dx: number, dy: number) => w.terrain(x + dx, y + dy) === Terrain.Railing;
  // Top of the wall, up to the railing, on the sides where there is a street
  for (const dy of [-1, 1])
    for (const dx of [-1, 1]) {
      if (![[dx, 0], [0, dy], [dx, dy]].some(([ox, oy]) => isStreet(w.terrain(x + ox, y + oy)))) continue;
      const [qx, qy] = [px + (dx < 0 ? 0 : 8), py + (dy < 0 ? 0 : 8)];
      rect(c, '#b8b0a4', qx, qy, 8, 8);
      rect(c, '#a09488', qx + Math.floor(hash(x, y, dx + dy + 60) * 5), qy + 4, 3, 1);
    }
  const [west, east, north, south] = [joins(-1, 0), joins(1, 0), joins(0, -1), joins(0, 1)];
  const [steel, dark, light] = ['#a4acbc', '#5c6474', '#e8ecf4'];
  if (north || south) {
    const [y0, y1] = [north ? 0 : 3, south ? TILE : 13];
    rect(c, 'rgba(40,40,72,.22)', px + 10, py + y0, 2, y1 - y0);
    rect(c, dark, px + 6, py + y0, 4, y1 - y0);
    rect(c, steel, px + 7, py + y0, 2, y1 - y0);
    rect(c, light, px + 7, py + y0, 1, y1 - y0);
  }
  if (west || east) {
    const [x0, x1] = [west ? 0 : 6, east ? TILE : 10];
    rect(c, 'rgba(40,40,72,.22)', px + x0, py + 13, x1 - x0, 2);
    for (const bar of [6, 9]) rect(c, steel, px + x0, py + bar, x1 - x0, 1);
    rect(c, dark, px + x0, py + 4, x1 - x0, 1);
    rect(c, light, px + x0, py + 2, x1 - x0, 1);
    rect(c, steel, px + x0, py + 3, x1 - x0, 1);
  }
  // Post
  rect(c, dark, px + 6, py + 2, 4, 11);
  rect(c, steel, px + 7, py + 2, 2, 10);
  rect(c, light, px + 7, py + 2, 1, 10);
}

/** Island whose street end has its curved pavement crossing this cell. */
const curbAt = (w: WorldMap, x: number, y: number) => {
  const t = w.terrain(x, y);
  if (t !== Terrain.Bulb && LAYER[t] !== 4) return undefined;
  return w.data.islands.find(({ bulb: b, toward }) => {
    const [dx, dy] = [x + 0.5 - b.x, y + 0.5 - b.y];
    if (dx * toward.x + dy * toward.y > b.road - 1) return false; // the street comes in here
    const away = Math.hypot(dx, dy);
    return away > b.road - 1 && away < b.outer + 1;
  });
};

/** Pavement around the round end of a street, pixel by pixel too. */
function curb(c: Ctx, w: WorldMap, { bulb: b }: Island, x: number, y: number, px: number, py: number) {
  const dot = 1 / TILE;
  const bulb = w.terrain(x, y) === Terrain.Bulb;
  // A garden path that arrives here goes on up to the pavement.
  const [ax, ay] = [x + 0.5 - b.x, y + 0.5 - b.y];
  const out = Math.abs(ax) > Math.abs(ay) ? [Math.sign(ax), 0] : [0, Math.sign(ay)];
  const path = w.terrain(x + out[0], y + out[1]) === Terrain.Paved;
  if (bulb) {
    if (path) rect(c, base(Terrain.Paved), px, py, TILE, TILE);
    else grass(c, x, y, px, py);
  }
  for (let v = 0; v < TILE; v++)
    for (let u = 0; u < TILE; u++) {
      const [mx, my] = [x + (u + 0.5) * dot - b.x, y + (v + 0.5) * dot - b.y];
      const away = Math.hypot(mx, my);
      if (away > b.outer) continue;
      const joint = Math.floor((Math.atan2(my, mx) * b.outer) / dot) % 12 === 0;
      const color =
        away < b.road ? base(Terrain.Asphalt)
        : away < b.road + dot ? '#8c8478'
        : away < b.road + 3 * dot ? '#f4ecdc'
        : away > b.outer - dot && !path ? '#8c8478'
        : joint ? '#c8b898'
        : base(Terrain.Paved);
      rect(c, color, px + u, py + v, 1, 1);
    }
}

/** Island drawn pixel by pixel, for a clean curve. */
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
    // The tree, in the wide part
    c.save();
    c.beginPath();
    c.rect(px, py, TILE, TILE);
    c.clip();
    drawLayeredConifer(c, px + Math.round((i.x - x) * TILE), py + Math.round((i.y + 0.5 - y) * TILE));
    c.restore();
  }
}

// ---------- Buildings ----------

/** Blocks of flats with three floors in sight, by their id in OpenStreetMap. */
const THREE_FLOORS = new Set([563485039, 563485040, 563485041]);

/** Buildings with their own drawing, instead of the generic roof and façade. */
const DRAWN_WHOLE: Partial<Record<BuildingKind, typeof drawChurch>> = {
  church: drawChurch, bulbhouse: () => {}, pumping: drawPumping, market: drawMarket, kiosk: drawKiosk, cross: drawCross, hoguera: drawHogueraBase, beachbar: drawBeachBar, table: drawTable,
  tabanu: drawTabanu, cancelas: drawCancelas, parasol: drawParasol, northgoal: drawNorthGoal, southgoal: drawSouthGoal,
  playground: drawFrame, springer: drawSpringer, bench: drawBench,
  chiki: drawChiki, awning: drawAwning, westwall: drawWestWall, eastwall: drawEastWall, ruin: drawRuin, barrier: drawBarrier, noentry: drawNoEntry, talltree: drawTallTreeBase,
  redhouse: drawRedHouse, yellowhouse: drawYellowHouse, rampart: drawRampart, dinghy: drawDinghy, harbourhouse: drawHarbourHouse, boatrack: drawBoatRack, bluerack: drawBlueRack, davit: drawDavit, bollard: drawBollard, buoy: drawBuoy, keep: drawKeep, chalet: drawChalet, rotonda: drawRotonda, parked: drawParkedCar, parkedside: drawParkedCar, diningroom: drawDiningRoom, slats: drawSlats, terraced: drawTerraced, portal: drawPortalFloor, sidewall: drawSideWall, planter: drawPlanter, hydrangea: drawHydrangea, twotone: drawTwoTone, hotel: drawHotel, lamp: drawLampBase, wicket: drawWicket, pole: drawPoleBase, bins: drawBins, greybins: drawBins, cypress: (c, _b, ox, oy) => drawCypress(c, ox, oy), litter: drawLitter, stop: drawStopBase, whitecar: drawParkedCar, gravelcar: drawParkedCar, recycling: drawRecycling, islet: drawIslet, seat: drawSeat,
  indiana: drawIndiana, villamar: drawVillamar,
  cornerhouse: drawCornerHouse, fruittree: drawFruitTree, plumtree: drawPlumTree, lemontree: drawLemonTree, redtree: drawRedTree, sapling: drawSapling, netting: drawNetting, lilacbush: drawLilacBush, rosebed: drawRoseBed,
  gardenhouse: drawGardenHouse, gardenannex: drawGardenAnnex, ironfence: drawIronFence, well: drawWell, pergola: drawPergola, flowerbed: drawFlowerBed, flowerpot: drawFlowerPot, crops: drawCrops, bush: drawBush, redbush: drawRedBush, whitebush: drawWhiteBush, juniper: drawJuniper, gardenvan: drawGardenVan, eaveshouse: drawEavesHouse, greenfence: drawGreenFence, brickwall: drawBrickWall, ruinwall: drawRuinWall, stonepine: drawStonePineBase,
};

/** Too small or thin to cast a shadow on the next tile, or with their own. */
const SLIGHT = new Set<BuildingKind>(['fruittree', 'plumtree', 'lemontree', 'redtree', 'sapling', 'netting', 'lilacbush', 'rosebed', 'ironfence', 'well', 'pergola', 'flowerbed', 'flowerpot', 'crops', 'bush', 'redbush', 'whitebush', 'juniper', 'gardenvan', 'greenfence', 'brickwall', 'ruinwall', 'stonepine', 'cross', 'hoguera', 'cancelas', 'table', 'parasol', 'northgoal', 'southgoal', 'playground', 'springer', 'bench', 'chiki', 'awning', 'westwall', 'eastwall', 'ruin', 'barrier', 'noentry', 'talltree', 'redhouse', 'yellowhouse', 'rampart', 'dinghy', 'boatrack', 'bluerack', 'davit', 'bollard', 'buoy', 'rotonda', 'parked', 'parkedside', 'slats', 'portal', 'sidewall', 'planter', 'hydrangea', 'twotone', 'lamp', 'wicket', 'pole', 'bins', 'greybins', 'cypress', 'litter', 'stop', 'seat', 'recycling', 'whitecar', 'gravelcar', 'islet', 'pumping', 'bulbhouse']);

function building(c: Ctx, w: WorldMap, index: number, x: number, y: number, px: number, py: number) {
  const b = w.data.buildings[index];
  plainBuilding(c, w, index, x, y, px, py);
  if (b.kind !== 'convent') return;
  c.save();
  c.beginPath();
  c.rect(px, py, TILE, TILE);
  c.clip();
  drawConvent(c, b, px - (x - b.x) * TILE, py - (y - b.y) * TILE, TILE, x - b.x, y - b.y);
  c.restore();
}

function plainBuilding(c: Ctx, w: WorldMap, index: number, x: number, y: number, px: number, py: number) {
  const b = w.data.buildings[index];
  const drawWhole = DRAWN_WHOLE[b.kind];
  if (drawWhole) {
    c.save();
    c.beginPath();
    c.rect(px, py, TILE, TILE);
    c.clip();
    drawWhole(c, b, px - (x - b.x) * TILE, py - (y - b.y) * TILE, TILE);
    c.restore();
    return;
  }
  const same = (dx: number, dy: number) => w.buildingIndex(x + dx, y + dy) === index;

  // Vertical run of this column: the south-facing façade at the bottom, the roof above it.
  let below = 0;
  while (same(0, below + 1)) below++;
  let above = 0;
  while (same(0, -above - 1)) above++;
  const length = above + below + 1;
  const front = Math.min(b.kind === 'shed' ? 1 : b.kind === 'convent' ? CONVENT_FRONT : THREE_FLOORS.has(b.id) ? 3 : 2, Math.floor(length / 2));
  // On the façade a stretch is whatever has its base on the same line; on the roof, also its ridge
  const run = (cx: number) => {
    if (w.buildingIndex(cx, y) !== index) return null;
    let [top, bottom] = [y, y];
    while (w.buildingIndex(cx, top - 1) === index) top--;
    while (w.buildingIndex(cx, bottom + 1) === index) bottom++;
    return { top, bottom };
  };
  const alike = (cx: number) => {
    const o = run(cx);
    return !!o && o.bottom === y + below && (below < front ? Math.floor((o.bottom - o.top + 1) / 2) >= front : o.top === y - above);
  };
  let [from, to] = [x, x];
  while (alike(from - 1)) from--;
  while (alike(to + 1)) to++;
  const door = doorOf(b);
  const has = b.kind !== 'shed' || to > from;
  drawHouseCell(c, b, {
    wide: to - from + 1, at: x - from, row: above, roof: length - front, front,
    door: has && door.y === y + below && door.x >= from && door.x <= to ? door.x - from : -1,
    left: from < x, right: to > x,
  }, px, py, TILE);
}

// ---------- Whole cell ----------

const INSIDES = { church: drawChurchInside, chiki: drawBarInside, market: drawMarketInside };
const insides = new Map<string, HTMLCanvasElement>();
/** The inside of a building is drawn whole only once, and then each of its cells is copied. */
function indoors(c: Ctx, w: WorldMap, x: number, y: number, px: number, py: number) {
  rect(c, DARK, px, py, TILE, TILE);
  const room = w.interiorAt(x, y);
  if (!room) return;
  let whole = insides.get(room.kind);
  if (!whole) {
    whole = document.createElement('canvas');
    whole.width = room.wide * TILE;
    whole.height = room.high * TILE;
    INSIDES[room.kind](whole.getContext('2d')!);
    insides.set(room.kind, whole);
  }
  c.drawImage(whole, (x - room.x) * TILE, (y - room.y) * TILE, TILE, TILE, px, py, TILE, TILE);
}

/** Where a pavement turns around a corner, its kerb follows a curve and the road takes the rest of the tile. */
function pavementBend(c: Ctx, w: WorldMap, x: number, y: number, px: number, py: number, frame: number) {
  const road = (dx: number, dy: number) => w.terrain(x + dx, y + dy) === Terrain.Asphalt;
  const dx = road(1, 0) ? 1 : road(-1, 0) ? -1 : 0;
  const dy = road(0, 1) ? 1 : road(0, -1) ? -1 : 0;
  if (!dx || !dy || road(-dx, 0) || road(0, -dy)) return;
  c.save();
  c.beginPath();
  const kerb: [number, number][] = [];
  for (let v = 0; v < TILE; v++)
    for (let u = 0; u < TILE; u++) {
      const away = Math.hypot(u + 0.5, v + 0.5);
      if (away < TILE - 2) continue;
      const at: [number, number] = [px + (dx > 0 ? u : TILE - 1 - u), py + (dy > 0 ? v : TILE - 1 - v)];
      if (away < TILE) kerb.push(at);
      else c.rect(...at, 1, 1);
    }
  c.clip();
  ground(c, w, Terrain.Asphalt, x, y, px, py, frame);
  c.restore();
  for (const at of kerb) rect(c, '#84808c', ...at, 1, 1);
}

/** The round corners of the mouth of the street to El Bosque, over whatever the tiles under them are. */
function bends(c: Ctx, w: WorldMap, x: number, y: number, px: number, py: number, frame: number) {
  const zone: Terrain[] = [];
  if (w.terrain(x, y) === Terrain.Island) return;
  const pixels: [number, number][][] = [[], [], [], [], []];
  for (let v = 0; v < TILE; v++)
    for (let u = 0; u < TILE; u++) {
      const at = bendAt(x * 16 + u + 0.5, y * 16 + v + 0.5);
      if (!at) continue;
      const { away, south } = at;
      const band = away > BEND.kerb ? 0 : away > BEND.kerb - 2 ? 1 : away > BEND.wallOut ? 2 : away > BEND.wallIn ? 3 : 4;
      zone[band] = [Terrain.Asphalt, Terrain.Asphalt, Terrain.Pavement, south ? Terrain.Wall : Terrain.GardenWall, Terrain.Grass][band];
      pixels[band].push([px + u, py + v]);
      if (band === 3) zone[3] = south ? Terrain.Wall : Terrain.GardenWall;
    }
  for (const band of [0, 2, 4]) {
    if (!pixels[band].length) continue;
    c.save();
    c.beginPath();
    for (const p of pixels[band]) c.rect(...p, 1, 1);
    c.clip();
    ground(c, w, zone[band], x, y, px, py, frame);
    c.restore();
  }
  for (const p of pixels[1]) rect(c, '#84808c', ...p, 1, 1);
  for (const p of pixels[3]) rect(c, zone[3] === Terrain.Wall ? '#a09488' : '#f4f0e4', ...p, 1, 1);
}

export function drawCell(c: Ctx, w: WorldMap, x: number, y: number, px: number, py: number, frame: number) {
  const t = w.terrain(x, y);
  if (t === Terrain.Floor || t === Terrain.Dark) return indoors(c, w, x, y, px, py);
  ground(c, w, t, x, y, px, py, frame);
  const round = curbAt(w, x, y);
  if (round) curb(c, w, round, x, y, px, py);
  else edges(c, w, t, x, y, px, py, frame);
  if (t === Terrain.Pavement) pavementBend(c, w, x, y, px, py, frame);
  const diagonal = t === Terrain.Wall || t === Terrain.Hedge ? slant(w, x, y) : null;
  if (diagonal) slanted(c, diagonal, t, x, y, px, py);
  else if (t === Terrain.Wall) wall(c, w, x, y, px, py);
  if (t === Terrain.StoneWall) {
    const beside = (dx: number, dy: number) => w.terrain(x + dx, y + dy) === t;
    drawStoneWall(c, x, y, px, py, TILE, beside(-1, 0), beside(1, 0));
  }
  if (t === Terrain.HedgeWall) {
    const beside = (dx: number) => w.terrain(x + dx, y) === t;
    const [up, down] = [-1, 1].map((dy) => w.terrain(x, y + dy) === t);
    if ((up || down) && !beside(-1) && !beside(1))
      drawHedgeWallDown(c, x, y, px, py, TILE, up, down, [1, 2].some((dx) => w.terrain(x + dx, y) === Terrain.Asphalt));
    else drawHedgeWall(c, x, y, px, py, TILE, beside(-1), beside(1));
  }
  if (t === Terrain.GardenWall) {
    const beside = (dx: number, dy: number, other: Terrain = t) => w.terrain(x + dx, y + dy) === other;
    drawGardenWall(c, x, y, px, py, TILE, {
      up: beside(0, -1), down: beside(0, 1), left: beside(-1, 0), right: beside(1, 0),
      gateLeft: beside(-1, 0, Terrain.Gate), gateRight: beside(1, 0, Terrain.Gate),
      round: beside(-1, 0) && beside(1, 0, Terrain.Pavement) && (beside(0, -1, Terrain.Pavement) || beside(0, 1, Terrain.Pavement)),
    });
  }
  const across = (other: Terrain) => w.terrain(x, y - 1) === other || w.terrain(x, y + 1) === other;
  if (t === Terrain.Paved && w.terrain(x, y - 1) === Terrain.GardenWall && w.terrain(x, y + 1) === Terrain.GardenWall) drawWoodenWicket(c, px, py);
  if (t === Terrain.Gate && across(Terrain.GardenWall)) drawWoodenGate(c, px, py, TILE);
  else if (t === Terrain.Gate) drawGate(c, px, py, TILE, w.terrain(x + 1, y) === Terrain.Gate);
  if (t === Terrain.Fence) fence(c, w, x, y, px, py);
  if (t === Terrain.Railing) railing(c, w, x, y, px, py);
  islands(c, w, x, y, px, py);
  bends(c, w, x, y, px, py, frame);
  drawGarden(c, w.data.gardens, t, x, y, px, py);
  for (const i of w.data.islands) drawFence(c, i, x, y, px, py);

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
  // Shadow a building casts to the east.
  const west = w.data.buildings[w.buildingIndex(x - 1, y)];
  const gable = west?.kind === 'chalet' && y < west.y + 2; // its roof slopes down there
  if (west && !gable && !SLIGHT.has(west.kind)) rect(c, 'rgba(40,40,72,.22)', px, py, 5, TILE);
}

export const isAnimated = (t: Terrain) => t === Terrain.Sea || t === Terrain.Pool;
