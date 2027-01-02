/** Map format and queries on it. No dependency on the engine or the browser. */
import type { Herd } from './herds.ts';
import type { Interior } from './interiors.ts';
import type { Vehicle } from './fleet.ts';
import { Shore } from './shore.ts';

export const Terrain = {
  Sea: '~',
  WetSand: ',',
  Sand: '.',
  Grass: 'g',
  Meadow: 'm',
  Scrub: 'b',
  Wood: 'T',
  /** Trimmed hedge between two gardens. */
  Hedge: 'h',
  /** Ground under a hedge or a trunk drawn from the gardens of the teardrop. */
  HedgeFoot: 'J',
  Rock: 'r',
  /** Loose rock on the sand. */
  Boulder: 'R',
  Pool: 'o',
  Pitch: 'x',
  /** Soft floor of a playground. */
  Rubber: 'u',
  Cemetery: '+',
  Wall: '#',
  /** Metal railing over a drop. */
  Railing: '=',
  /** Wooden fence, over grass. */
  Fence: 'f',
  /** Low garden wall with a lattice, over grass. */
  GardenWall: 'w',
  /** Ground under a curved enclosure, drawn from its island. */
  CurvedWall: 'W',
  /** Wall of brown stone with a concrete cap and pillars with white globes, over grass. */
  StoneWall: 'B',
  /** Low concrete wall with a tall hedge on top. */
  HedgeWall: 'H',
  /** Closed iron gate in one of those walls. */
  Gate: 'v',
  Asphalt: 'A',
  Paved: 'P',
  Path: 'd',
  /** Pale slabs along a street, with a kerb. */
  Pavement: 's',
  Steps: 'S',
  /** Steps climbed sideways, from east to west. */
  SideSteps: 'Z',
  Square: 'Q',
  Parking: 'K',
  /** Car park whose cars stand sideways, facing east or west. */
  SideParking: 'k',
  /** Planted island in the middle of the road. */
  Island: 'i',
  /** Round end of a street, with the pavement that surrounds it. */
  Bulb: 'c',
  /** Concrete quay of the port. */
  Concrete: 'q',
  /** Slipway, down into the water. */
  Slip: 'p',
  /** Floor inside a building. */
  Floor: '0',
  /** Inside a building, whatever is not floor, and the darkness around it. */
  Dark: '_',
} as const;
export type Terrain = (typeof Terrain)[keyof typeof Terrain];

export type BuildingKind = 'house' | 'shed' | 'hotel' | 'convent' | 'church' | 'pumping' | 'market' | 'kiosk' | 'cross' | 'hoguera' | 'beachbar' | 'tabanu' | 'cancelas' | 'table' | 'parasol' | 'northgoal' | 'southgoal' | 'playground' | 'springer' | 'bench' | 'chiki' | 'awning' | 'westwall' | 'eastwall' | 'ruin' | 'barrier' | 'noentry' | 'talltree' | 'redhouse' | 'yellowhouse' | 'rampart' | 'dinghy' | 'harbourhouse' | 'boatrack' | 'bluerack' | 'davit' | 'bollard' | 'buoy' | 'keep' | 'chalet' | 'rotonda' | 'parked' | 'parkedside' | 'diningroom' | 'slats' | 'terraced' | 'portal' | 'planter' | 'hydrangea' | 'sidewall' | 'twotone' | 'lamp' | 'wicket' | 'pole' | 'bins' | 'litter' | 'stop' | 'seat' | 'indiana' | 'villamar' | 'gardenhouse' | 'gardenannex' | 'ironfence' | 'well' | 'pergola' | 'flowerbed' | 'flowerpot' | 'crops' | 'bush' | 'redbush' | 'whitebush' | 'juniper' | 'gardenvan' | 'eaveshouse' | 'greenfence' | 'brickwall' | 'ruinwall' | 'stonepine' | 'cornerhouse' | 'fruittree' | 'plumtree' | 'lemontree' | 'redtree' | 'sapling' | 'netting' | 'lilacbush' | 'rosebed' | 'cypress' | 'recycling' | 'whitecar' | 'gravelcar' | 'islet' | 'greybins' | 'bulbhouse';

export type Building = {
  /** Way or relation id in OpenStreetMap; 0 if it is not there. */
  id: number;
  kind: BuildingKind;
  /** Roof material according to the aerial photo. */
  roof: 'tile' | 'slate';
  x: number;
  y: number;
  /** Building footprint, row by row: '#' occupied, ' ' free. */
  rows: string[];
  /** Which half of a semi-detached pair it is. */
  half?: 'left' | 'right';
  /** Walls of a house that stands at its real angle, as rings of corners in tiles from (x, y). */
  outlines?: [x: number, y: number][][];
  /** Cell of the front door, if it does not look south. */
  door?: { x: number; y: number };
};

/** Sports court with its markings, over pitch terrain. Measured in tiles. */
export type Court = { x: number; y: number; wide: number; high: number };

/** Walls and gates on a circle around the bulb of a street. Bearings are compass degrees, clockwise from `from` to `to`. */
export type Fence = { radius: number; from: number; to: number; gates: { from: number; to: number; kind: 'wood' | 'green' | 'iron' | 'navy' }[] };

export const fenceBearing = (dx: number, dy: number) => ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;

/** Teardrop island: one round end and one pointed end. Measured in tiles. */
export type Island = {
  /** Centre of the round end. */
  x: number;
  y: number;
  radius: number;
  /** From that centre to the tip. */
  length: number;
  /** Which way the tip points. */
  toward: { x: number; y: number };
  /** Round end of the street around it: radius of the roadway and of the pavement's outer edge. */
  bulb: { x: number; y: number; road: number; outer: number };
  /** Enclosure of the plots around that end. */
  fence?: Fence;
};

/** Is the point inside the teardrop, shrunk by `inset` tiles all around? */
export function insideIsland(i: Island, px: number, py: number, inset = 0): boolean {
  const [dx, dy] = [px - i.x, py - i.y];
  const radius = i.radius - inset;
  if (radius <= 0) return false;
  if (dx * dx + dy * dy <= radius * radius) return true;
  // Outside the circle, the two tangent lines that meet at the tip.
  const sin = i.radius / i.length;
  const tip = radius / sin;
  const ahead = dx * i.toward.x + dy * i.toward.y;
  const aside = Math.abs(dx * i.toward.y - dy * i.toward.x);
  return ahead >= radius * sin && ahead <= tip && aside <= ((tip - ahead) * sin) / Math.sqrt(1 - sin * sin);
}

/** Zebra crossing. Traffic goes along its short side, of two tiles. */
export type Crossing = { x: number; y: number; wide: number; high: number };

/** Way of a car through the village: ends and corners of the line of its streets, and how many tiles wide each one is from there on. */
export type Drive = [x: number, y: number, wide: number][];

/** Ways, hedges and trees around the teardrop, in tiles. */
export type Gardens = {
  ways: { wide: number; points: [x: number, y: number][] }[];
  bushes: [x: number, y: number, red: number][];
  trees: [x: number, y: number, radius: number][];
};

export type VehicleKind = 'bike' | 'boat' | 'surf';

export type MapData = {
  width: number;
  height: number;
  metersPerTile: number;
  /** North-west corner in the real world. */
  origin: { lat: number; lon: number };
  spawn: { x: number; y: number };
  terrain: string[];
  buildings: Building[];
  /** Rows of the village; those below are the insides of buildings. */
  outdoors: number;
  interiors: Interior[];
  islands: Island[];
  gardens: Gardens;
  courts: Court[];
  crossings: Crossing[];
  drives: Drive[];
  /** Walks of the neighbours: ends and corners. */
  strolls: [x: number, y: number][][];
  /** Top-left tile of each group on the sand, of 3×3 tiles. */
  sunbathers: { x: number; y: number }[];
  /** People in the sea, near the shore. */
  bathers: { x: number; y: number }[];
  /** Where bikes, boats and surfboards are waiting. */
  vehicles: { kind: VehicleKind; x: number; y: number; motor?: boolean }[];
  /** Where there are cows and sheep grazing. */
  herds: Herd[];
  /** A tile of each rock where seagulls live. */
  gulls: { x: number; y: number }[];
  /** Known places, for the debug panel. */
  places: { name: string; x: number; y: number }[];
};

const STREETS = new Set<string>([
  Terrain.Asphalt,
  Terrain.Paved,
  Terrain.Pavement,
  Terrain.Path,
  Terrain.Steps,
  Terrain.SideSteps,
  Terrain.Square,
  Terrain.Parking,
  Terrain.SideParking,
  Terrain.Bulb,
  Terrain.Concrete,
  Terrain.Slip,
]);

export const isStreet = (t: string) => STREETS.has(t);
export const isSand = (t: string) => t === Terrain.Sand || t === Terrain.WetSand;
export const isLawn = (t: string) => t === Terrain.Grass || t === Terrain.Meadow;
export const isWalkableTerrain = (t: string) => isStreet(t) || isSand(t) || isLawn(t) || t === Terrain.Pitch || t === Terrain.Rubber || t === Terrain.Floor;

/** Cell of the front door, on the south-facing façade. */
export function doorOf(b: Building): { x: number; y: number } {
  if (b.door) return b.door;
  const front = b.rows[b.rows.length - 1];
  return { x: b.x + Math.floor((front.indexOf('#') + front.lastIndexOf('#')) / 2), y: b.y + b.rows.length - 1 };
}

/** Tiles of calm water south of any land: the waves come from the north. */
const SHELTER = 30;

export class WorldMap {
  readonly data: MapData;
  /** Gates that open to whoever wants to go through: their row, and the tiles in front of each side. */
  readonly gates: { y: number; west: number; east: number }[];
  private readonly buildingAtCell: Int16Array;
  /** The beach under the tide. Until it rises for the first time, the sea is at its lowest. */
  private shore: Shore | null = null;

  constructor(data: MapData) {
    this.data = data;
    this.gates = data.buildings.filter((b) => b.kind === 'portal').map((b) => ({ y: b.y + 1, west: b.x - 1, east: b.x + b.rows[0].length }));
    this.buildingAtCell = new Int16Array(data.width * data.height).fill(-1);
    data.buildings.forEach((b, i) =>
      b.rows.forEach((row, dy) => {
        for (let dx = 0; dx < row.length; dx++)
          if (row[dx] === '#') this.buildingAtCell[(b.y + dy) * data.width + b.x + dx] = i;
      }),
    );
  }

  /** Bikes, boats and surfboards at their initial place. */
  vehicles(): Vehicle[] {
    return this.data.vehicles.map((v, id) => ({ id, ...v, by: null }));
  }

  inside(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.data.width && y < this.data.height;
  }

  /** The inside of a building that tile belongs to. */
  interiorAt(x: number, y: number): Interior | undefined {
    return y < this.data.outdoors ? undefined : this.data.interiors.find((r) => x >= r.x && y >= r.y && x < r.x + r.wide && y < r.y + r.high);
  }

  /** Brings the tide to that level, from 0 to 1. Returns the tiles that have changed. */
  rise(level: number): { x: number; y: number }[] {
    if (!this.shore && level <= 0) return [];
    return (this.shore ??= new Shore(this.data)).rise(level);
  }

  /** Where something left there is with this tide: on the sand, pushed up by the sea; in the water, near its edge. */
  drift(x: number, y: number, floats: boolean, away = 1): { x: number; y: number } {
    if (!this.shore) return { x, y };
    return floats ? this.shore.afloat(x, y, away) : this.shore.ashore(x, y);
  }

  /** Terrain of a cell, with the tide as it is; outside the map, the edge repeats. */
  terrain(x: number, y: number): Terrain {
    const cx = Math.min(Math.max(x, 0), this.data.width - 1);
    const cy = Math.min(Math.max(y, 0), this.data.height - 1);
    return this.shore?.flooded[cy * this.data.width + cx] ? Terrain.Sea : (this.data.terrain[cy][cx] as Terrain);
  }

  /** Tiles of the same terrain connected to this one, itself first. */
  patch(x: number, y: number): { x: number; y: number }[] {
    const cells = [{ x, y }];
    const seen = new Set([y * this.data.width + x]);
    for (const c of cells)
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [nx, ny] = [c.x + dx, c.y + dy];
        const key = ny * this.data.width + nx;
        if (!this.inside(nx, ny) || seen.has(key) || this.terrain(nx, ny) !== this.terrain(x, y)) continue;
        seen.add(key);
        cells.push({ x: nx, y: ny });
      }
    return cells;
  }

  /** Index into `data.buildings`, or -1. */
  buildingIndex(x: number, y: number): number {
    return this.inside(x, y) ? this.buildingAtCell[y * this.data.width + x] : -1;
  }

  isWalkable(x: number, y: number): boolean {
    const building = this.buildingIndex(x, y);
    return this.inside(x, y) && (building < 0 || this.data.buildings[building].kind === 'wicket') && isWalkableTerrain(this.terrain(x, y));
  }

  /** Can you be there on foot, by bike or by boat? With a surfboard, both on land and at sea. */
  allows(x: number, y: number, travel: 'foot' | VehicleKind): boolean {
    const sea = this.inside(x, y) && this.terrain(x, y) === Terrain.Sea && this.buildingIndex(x, y) < 0;
    return travel === 'boat' ? sea : (travel === 'surf' && sea) || this.isWalkable(x, y);
  }

  /** Can one take that step? The grass stands above the beach: the ways down are the streets and the stairs. */
  steps(from: { x: number; y: number }, to: { x: number; y: number }, travel: 'foot' | VehicleKind): boolean {
    const [a, b] = [this.terrain(from.x, from.y), this.terrain(to.x, to.y)];
    return this.allows(to.x, to.y, travel) && !(isLawn(a) && isSand(b)) && !(isSand(a) && isLawn(b));
  }

  /** The other side of the gate that is right in front, if there is one, and which way it is. */
  throughGate(x: number, y: number): { x: number; y: number; way: 'left' | 'right' } | null {
    for (const g of this.gates) {
      if (y !== g.y) continue;
      if (x === g.west) return { x: g.east, y, way: 'right' };
      if (x === g.east) return { x: g.west, y, way: 'left' };
    }
    return null;
  }

  /** Can one go there swimming? Into the water from the sand or the slipway, and out of it by the same places. */
  swims(from: { x: number; y: number }, to: { x: number; y: number }): boolean {
    const beach = (p: { x: number; y: number }) => isSand(this.terrain(p.x, p.y)) || this.terrain(p.x, p.y) === Terrain.Slip;
    const sea = (p: { x: number; y: number }) => this.allows(p.x, p.y, 'boat');
    return sea(to) ? sea(from) || beach(from) : sea(from) && beach(to) && this.isWalkable(to.x, to.y);
  }

  /** Is it open sea, where waves reach? */
  hasWaves(x: number, y: number): boolean {
    for (let d = 0; d <= SHELTER; d++) if (this.terrain(x, y - d) !== Terrain.Sea) return false;
    return true;
  }

  /** Where something left there ends up. Surfboards wash ashore: at sea nobody could get to them. */
  parking(x: number, y: number, kind: VehicleKind): { x: number; y: number } | null {
    return this.nearest(x, y, kind === 'surf' ? 'foot' : kind);
  }

  /** Nearest valid tile, at most `reach` tiles away. */
  nearest(x: number, y: number, travel: 'foot' | VehicleKind, reach = Infinity): { x: number; y: number } | null {
    let best = null;
    let bestDistance = Infinity;
    const { width, height } = this.data;
    for (let cy = Math.max(0, y - reach); cy <= Math.min(height - 1, y + reach); cy++)
      for (let cx = Math.max(0, x - reach); cx <= Math.min(width - 1, x + reach); cx++) {
        const distance = (cx - x) ** 2 + (cy - y) ** 2;
        if (distance >= bestDistance || Math.max(Math.abs(cx - x), Math.abs(cy - y)) > reach) continue;
        if (!this.allows(cx, cy, travel)) continue;
        bestDistance = distance;
        best = { x: cx, y: cy };
      }
    return best;
  }
}
