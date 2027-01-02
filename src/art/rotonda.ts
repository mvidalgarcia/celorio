/** The curved block of flats of La Rotonda: red and white floors with long balconies that follow the bend. */
import { doorOf, type Building } from '../core/map.ts';

type Ctx = CanvasRenderingContext2D;

const C = {
  red: '#c05038', redDark: '#983828', white: '#f4f0e4', whiteDark: '#d4ccbc', slab: '#fcfcf8', slabDark: '#a8a8a8',
  glass: '#587090', glassLight: '#a8c8e0', shutter: '#e0dcd0', rim: '#9ca0a4', rimDark: '#64686c',
  roof: '#747c88', roofLight: '#848c98', roofDark: '#5c646f', seam: '#4c545e', grass: '#48984c', flower: '#e04858', awning: '#d06838',
};

/** Height of a floor, of the ground floor and of the concrete rim of the roof, as seen from the front. */
const FLOOR = 13;
const GROUND = 15;
const RIM = 4;
const FRONT = GROUND + FLOOR * 3 + RIM;
/** Width of each floor on the side of the street, seen almost from above. */
const SIDE = 6;
const SIDES = SIDE * 4 + 2;

/** The average of a line around each point: it turns its corners into bends. */
function smooth(line: (at: number) => number, reach: number) {
  return (at: number) => {
    let sum = 0;
    for (let i = -reach; i <= reach; i += 4) sum += line(at + i);
    return sum / (Math.floor((reach * 2) / 4) + 1);
  };
}

/** Line through points sorted by `at`. */
function through(points: { at: number; value: number }[]) {
  return (at: number) => {
    const next = points.findIndex((p) => p.at >= at);
    if (next < 0) return points[points.length - 1].value;
    if (next === 0) return points[0].value;
    const [a, b] = [points[next - 1], points[next]];
    return a.value + ((b.value - a.value) * (at - a.at)) / (b.at - a.at);
  };
}

/** Color of the front at `up` pixels from the ground. `along` runs along the building. */
function front(along: number, up: number, painted: boolean, door: number): string {
  if (up < GROUND) {
    const fromDoor = along - door;
    if (fromDoor >= 2 && fromDoor < 14 && up < 13) return fromDoor < 4 || fromDoor >= 12 || up >= 11 ? C.slab : fromDoor === 7 || fromDoor === 8 ? C.redDark : C.glass;
    const shop = along % 28;
    if (up === GROUND - 1) return C.slabDark;
    if (up < 2) return C.redDark;
    if (shop >= 6 && shop < 20 && up < 12 && Math.abs(fromDoor - 8) > 22) return shop === 6 || shop === 19 || up === 11 ? C.slab : up % 3 === 0 ? C.whiteDark : C.shutter;
    return C.red;
  }
  const floor = Math.floor((up - GROUND) / FLOOR);
  if (floor > 2) return up >= FRONT - 1 ? C.rimDark : C.rim;
  const at = (up - GROUND) % FLOOR;
  // Balcony: slab, rails and handrail
  if (at < 2) return at === 0 ? C.slabDark : C.slab;
  const wall = painted ? C.red : C.white;
  const bay = (along + floor * 4) % 22;
  const flowers = (along + floor * 34) % 88 < 8;
  if (at === 6) return flowers ? (along % 4 < 2 ? C.flower : C.grass) : C.slab;
  if (at === 5 && flowers) return C.grass;
  const window = bay >= 4 && bay < 16;
  const behind = !window ? wall : bay < 5 || bay >= 15 ? C.slab : bay < 10 ? C.glass : floor === 1 ? C.glass : C.shutter;
  if (at < 6) return along % 3 === 0 ? C.slab : behind;
  if (at === FLOOR - 1) return painted ? C.redDark : C.whiteDark; // shadow of the next balcony
  if (at === FLOOR - 2 && (along + floor * 50) % 132 < 24) return C.awning;
  return window && at === 10 && bay < 9 && bay > 4 ? C.glassLight : behind;
}

/** Color of the side of the street at `inside` pixels from its edge. */
function side(along: number, inside: number, painted: boolean): string {
  if (inside >= SIDE * 4) return inside === SIDE * 4 ? C.rim : C.rimDark;
  const floor = Math.floor(inside / SIDE);
  const at = inside % SIDE;
  if (floor === 0) return at === SIDE - 1 ? C.slabDark : along % 20 < 10 && at > 0 ? C.shutter : C.red;
  if (at < 2) return at === 0 ? C.slab : along % 3 === 0 ? C.slab : C.slabDark;
  const bay = (along + floor * 5) % 18;
  if (bay < 9) return bay === 0 || bay === 8 ? C.slab : bay < 5 ? C.glass : C.shutter;
  return at === SIDE - 1 ? (painted ? C.redDark : C.whiteDark) : painted ? C.red : C.white;
}

function paint(c: Ctx, b: Building, tile: number) {
  const [width, height] = [b.rows[0].length * tile, b.rows.length * tile];
  const starts = b.rows.map((row) => row.indexOf('#'));
  const bottoms = [...b.rows[0]].map((_, x) => b.rows.findLastIndex((row) => row[x] === '#') + 1);
  const high = b.rows.length;
  const last = b.rows[high - 1];
  // The steps of the outline become curves that go through their inner corners
  const bend = starts.findIndex((start, y) => y > 0 && start <= Math.min(...starts.slice(1, high - 6)));
  const edge = smooth(through(starts.slice(0, bend + 1).map((start, y) => ({ at: y * tile, value: (y ? starts[y - 1] : start) * tile }))), 40);
  const from = last.indexOf('#');
  const to = last.lastIndexOf('#') + 1;
  // Columns of the north arm, whose front is the hollow side
  const arm = bottoms.findIndex((bottom, x) => x >= to && bottom < high - 12);
  const hollow = smooth(through(bottoms.slice(arm).map((bottom, i) => ({ at: (arm + i) * tile, value: bottom * tile }))), 40);
  const door = (doorOf(b).x - b.x) * tile;
  const box = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };

  for (let y = 0; y < height; y++) {
    const row = b.rows[Math.floor(y / tile)];
    const left = y < bend * tile ? Math.round(edge(y)) : from * tile;
    for (let x = left; x < width; x++) {
      const column = Math.floor(x / tile);
      if (row[column] !== '#') continue;
      const ground = column >= arm ? Math.round(hollow(x)) : column < to ? height : Infinity;
      const up = ground - 1 - y;
      if (up < 0) continue;
      let color: string;
      const inside = x - left;
      if (up < FRONT) color = front(x, up, column >= arm ? x > width - 70 : x < from * tile + 34, column >= arm ? -99 : door);
      else if (inside < SIDES) color = side(y, inside, y < bend * tile * 0.75);
      else {
        // Sheets of the roof, fanning out with the bend
        const turn = Math.round(y + (y < bend * tile ? (x - left) * 0.55 : 0));
        color = turn % 64 < 2 ? C.seam : turn % 8 === 0 ? C.roofDark : inside < SIDES + 14 ? C.roofLight : C.roof;
        if (row[column + 1] !== '#' && x % tile >= tile - 2) color = C.rimDark;
        if (y < 3) color = C.rim;
      }
      box(color, x, y, 1, 1);
    }
  }

  // Brick box of the lift, and the aerial
  const [bx, by] = [from * tile + 58, (bend + 2) * tile];
  box('rgba(40,40,64,.3)', bx + 20, by + 8, 7, 24);
  box('#d86848', bx, by, 20, 16);
  box('#e88860', bx, by, 20, 2);
  box(C.redDark, bx, by + 16, 20, 14);
  box(C.glass, bx + 7, by + 20, 6, 10);
  box('#c8ccd0', bx + 9, by - 16, 1, 18);
  box('#c8ccd0', bx + 5, by - 15, 9, 1);
  box('#c8ccd0', bx + 6, by - 11, 7, 1);

  // Recycling bins on the pavement, where the outline sticks out
  const bins = [['#e8b830', '#b88818'], ['#3858b8', '#203880'], ['#389058', '#206038']];
  const stub = starts.findIndex((start, y) => y > bend && start < from);
  if (stub > 0) {
    box('#ecdcc0', 0, stub * tile, from * tile, 4 * tile);
    bins.forEach(([color, dark], i) => {
      const y = stub * tile + 3 + i * 20;
      box('rgba(40,40,64,.28)', 2, y + 14, 14, 3);
      box(dark, 2, y, 12, 16);
      box(color, 2, y, 12, 8);
      box(color, 3, y + 9, 10, 5);
      box('#282830', 5, y + 3, 6, 2);
    });
  }
}

let drawn: { b: Building; canvas: HTMLCanvasElement } | undefined;

/** Draws the whole block with its top-left corner at (ox, oy). Painted pixel by pixel, so it is kept. */
export function drawRotonda(c: Ctx, b: Building, ox: number, oy: number, tile: number) {
  if (drawn?.b !== b) {
    const canvas = document.createElement('canvas');
    canvas.width = b.rows[0].length * tile;
    canvas.height = b.rows.length * tile;
    paint(canvas.getContext('2d')!, b, tile);
    drawn = { b, canvas };
  }
  c.drawImage(drawn.canvas, ox, oy);
}
