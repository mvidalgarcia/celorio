/**
 * The two round corners of the mouth of the street to El Bosque, as quarter circles around a centre in tiles: the road
 * outside, then the kerb, a pavement of pale slabs, a wall (white lattice to the north, stone to the south) and grass.
 */
export const BENDS = [{ x: 178, y: 396, south: false }, { x: 178, y: 411, south: true }];

/** Radius in pixels, at 16 per tile: outer edge of the kerb, and both faces of the wall. */
export const BEND = { kerb: 104, wallOut: 91, wallIn: 85 };

/** Distance in pixels from the centre of the bend that covers that point (in pixels of the map), if any does. */
export function bendAt(px: number, py: number): { away: number; south: boolean } | null {
  for (const b of BENDS) {
    const [dx, dy] = [px - b.x * 16, py - b.y * 16];
    if (dx < 0 && dx > -BEND.kerb - 8 && (b.south ? dy < 0 && dy > -BEND.kerb - 8 : dy > 0 && dy < BEND.kerb + 8))
      return { away: Math.hypot(dx, dy), south: b.south };
  }
  return null;
}
