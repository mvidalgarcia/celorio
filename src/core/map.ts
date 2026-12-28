/** Map format and queries on it. No dependency on the engine or the browser. */
import type { Vehicle } from './fleet.ts';

export const Terrain = {
  Sea: '~',
  WetSand: ',',
  Sand: '.',
  Grass: 'g',
  Meadow: 'm',
  Scrub: 'b',
  Wood: 'T',
  Rock: 'r',
  /** Loose rock on the sand. */
  Boulder: 'R',
  Pool: 'o',
  Pitch: 'x',
  Cemetery: '+',
  Wall: '#',
  Asphalt: 'A',
  Paved: 'P',
  Path: 'd',
  Steps: 'S',
  Square: 'Q',
  Parking: 'K',
  /** Planted island in the middle of the road. */
  Island: 'i',
} as const;
export type Terrain = (typeof Terrain)[keyof typeof Terrain];

export type BuildingKind = 'house' | 'shed' | 'hotel' | 'convent' | 'church';

export type Building = {
  /** Way or relation id in OpenStreetMap. */
  id: number;
  kind: BuildingKind;
  /** Roof material according to the aerial photo. */
  roof: 'tile' | 'slate';
  x: number;
  y: number;
  /** Building footprint, row by row: '#' occupied, ' ' free. */
  rows: string[];
};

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

export type VehicleKind = 'bike' | 'boat';

export type MapData = {
  width: number;
  height: number;
  metersPerTile: number;
  /** North-west corner in the real world. */
  origin: { lat: number; lon: number };
  spawn: { x: number; y: number };
  terrain: string[];
  buildings: Building[];
  islands: Island[];
  /** Where bikes and boats are waiting. */
  vehicles: { kind: VehicleKind; x: number; y: number }[];
  /** Known places, for the debug panel. */
  places: { name: string; x: number; y: number }[];
};

const STREETS = new Set<string>([
  Terrain.Asphalt,
  Terrain.Paved,
  Terrain.Path,
  Terrain.Steps,
  Terrain.Square,
  Terrain.Parking,
]);

export const isStreet = (t: string) => STREETS.has(t);
export const isSand = (t: string) => t === Terrain.Sand || t === Terrain.WetSand;
export const isWalkableTerrain = (t: string) => isStreet(t) || isSand(t);

/** Cell of the front door, on the south-facing façade. */
export function doorOf(b: Building): { x: number; y: number } {
  const front = b.rows[b.rows.length - 1];
  return { x: b.x + Math.floor((front.indexOf('#') + front.lastIndexOf('#')) / 2), y: b.y + b.rows.length - 1 };
}

export class WorldMap {
  readonly data: MapData;
  private readonly buildingAtCell: Int16Array;

  constructor(data: MapData) {
    this.data = data;
    this.buildingAtCell = new Int16Array(data.width * data.height).fill(-1);
    data.buildings.forEach((b, i) =>
      b.rows.forEach((row, dy) => {
        for (let dx = 0; dx < row.length; dx++)
          if (row[dx] === '#') this.buildingAtCell[(b.y + dy) * data.width + b.x + dx] = i;
      }),
    );
  }

  /** Bikes and boats at their initial place. */
  vehicles(): Vehicle[] {
    return this.data.vehicles.map((v, id) => ({ id, ...v, by: null }));
  }

  inside(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.data.width && y < this.data.height;
  }

  /** Terrain of a cell; outside the map, the edge repeats. */
  terrain(x: number, y: number): Terrain {
    const cx = Math.min(Math.max(x, 0), this.data.width - 1);
    const cy = Math.min(Math.max(y, 0), this.data.height - 1);
    return this.data.terrain[cy][cx] as Terrain;
  }

  /** Index into `data.buildings`, or -1. */
  buildingIndex(x: number, y: number): number {
    return this.inside(x, y) ? this.buildingAtCell[y * this.data.width + x] : -1;
  }

  isWalkable(x: number, y: number): boolean {
    return this.inside(x, y) && this.buildingIndex(x, y) < 0 && isWalkableTerrain(this.terrain(x, y));
  }

  /** Can you be there on foot, by bike or by boat? */
  allows(x: number, y: number, travel: 'foot' | VehicleKind): boolean {
    return travel === 'boat' ? this.inside(x, y) && this.terrain(x, y) === Terrain.Sea : this.isWalkable(x, y);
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
