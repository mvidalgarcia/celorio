/** Bike and boat, on their own or with the character on board. */
import type { Direction } from '../core/actor.ts';
import { CHARACTER, drawCharacter, type Look } from './character.ts';

type Kind = 'bike' | 'boat' | 'motor';

export const VEHICLE_SIZE: Record<Kind, { width: number; height: number }> = {
  bike: { width: 26, height: 28 },
  boat: { width: 40, height: 36 },
  motor: { width: 40, height: 36 },
};

type Ctx = CanvasRenderingContext2D;
type Rect = (color: string, x: number, y: number, w: number, h: number) => void;

/** Draws inside a `VEHICLE_SIZE` frame. Without a `rider`, the parked vehicle. */
export function drawVehicle(
  c: Ctx, kind: Kind, ox: number, oy: number, dir: Direction, frame: number, rider: Look | null,
) {
  const { width } = VEHICLE_SIZE[kind];
  const mirror = dir === 'right';
  const r: Rect = (color, x, y, w, h) => {
    c.fillStyle = color;
    c.fillRect(ox + (mirror ? width - x - w : x), oy + y, w, h);
  };
  /** The character, cut off after `rows` so the lower part stays hidden. */
  const person = (x: number, y: number, rows: number) => {
    if (!rider) return;
    c.save();
    c.beginPath();
    c.rect(ox + x, oy + y, CHARACTER.width, rows);
    c.clip();
    drawCharacter(c, ox + x, oy + y, dir, 0, rider);
    c.restore();
  };
  if (kind === 'bike') bike(r, dir, frame, rider, person);
  else boat(r, dir, frame, !!rider, person, kind === 'motor');
}

type Person = (x: number, y: number, rows: number) => void;

const BIKE = { tyre: '#302838', rim: '#b8b8c8', frame: '#d84048', metal: '#686878', saddle: '#483028', shoe: '#483028' };

function bike(r: Rect, dir: Direction, frame: number, rider: Look | null, person: Person) {
  if (dir === 'left' || dir === 'right') {
    r('rgba(32,32,64,.28)', 3, 26, 21, 2);
    for (const x of [1, 15]) {
      r(BIKE.tyre, x + 2, 17, 6, 10);
      r(BIKE.tyre, x, 19, 10, 6);
      r(BIKE.tyre, x + 1, 18, 8, 8);
      r(BIKE.rim, x + 3, 19, 4, 6);
      r(BIKE.rim, x + 2, 20, 6, 4);
      // The spokes turn when pedalling
      if (frame === 1) r(BIKE.metal, x + 2, 21, 6, 1);
      else r(BIKE.metal, x + 4, 19, 1, 6);
      r(BIKE.tyre, x + 4, 21, 2, 2);
    }
    // Frame, handlebars and saddle
    r(BIKE.frame, 7, 16, 11, 2);
    r(BIKE.frame, 6, 17, 2, 5);
    r(BIKE.frame, 8, 18, 2, 2);
    r(BIKE.frame, 10, 20, 2, 2);
    r(BIKE.frame, 12, 21, 7, 2);
    r(BIKE.frame, 16, 17, 2, 5);
    r(BIKE.metal, 7, 12, 2, 5);
    r(BIKE.tyre, 4, 12, 4, 2);
    r(BIKE.metal, 16, 14, 2, 3);
    r(BIKE.saddle, 14, 13, 6, 2);
    person(6, 0, 16);
    const down = frame === 1 ? 3 : 0;
    r(BIKE.metal, 12, 21, 2, 3);
    if (rider && frame >= 0) {
      r(BIKE.tyre, 11, 15, 5, 5 + down);
      r(rider.trousers, 12, 15, 3, 4 + down);
      r(BIKE.shoe, 10, 19 + down, 5, 2);
    }
    return;
  }
  const front = dir === 'down';
  r('rgba(32,32,64,.28)', 7, 26, 12, 2);
  if (!front) r(BIKE.tyre, 5, 12, 16, 2); // handlebars, behind the body
  person(5, 0, 16);
  r(BIKE.tyre, 11, 16, 4, 11);
  r(BIKE.rim, 12, frame === 1 ? 18 : 20, 2, 5);
  if (rider && frame >= 0) {
    const [l, rr] = frame === 0 ? [1, 1] : frame === 1 ? [3, 0] : [0, 3];
    for (const [x, d] of [[7, l], [16, rr]]) {
      r(BIKE.tyre, x - 1, 15, 5, 5 + d);
      r(rider.trousers, x, 15, 3, 4 + d);
      r(BIKE.shoe, x, 19 + d, 3, 2);
    }
  }
  if (front) {
    r(BIKE.tyre, 4, 13, 5, 2);
    r(BIKE.tyre, 17, 13, 5, 2);
    r(BIKE.metal, 9, 14, 8, 2);
    r(BIKE.frame, 11, 14, 4, 4);
    r('#f8e060', 12, 15, 2, 2);
  } else r('#e02040', 12, 16, 2, 2);
}

const BOAT = { line: '#283048', hull: '#f8f8f0', shade: '#c8d0d8', stripe: '#2868b8', wood: '#b87840', dark: '#885020', oar: '#e0b070', foam: '#d8f0ff', motor: '#302c38', red: '#d04038', glass: '#a8d8f0' };

function boat(r: Rect, dir: Direction, frame: number, rider: boolean, person: Person, motor: boolean) {
  // Oars: forward, middle and back
  const sweep = [0, -4, 4][Math.max(0, frame)];
  if (dir === 'left' || dir === 'right') {
    if (rider && frame > 0) for (const [x, y] of [[36, 20], [38, 24], [35, 28]]) r(BOAT.foam, x, y, 2, 1);
    // Far gunwale and interior; the bow is on the left
    for (const [y, x0, x1] of [[17, 8, 34], [18, 5, 36], [19, 3, 37], [20, 2, 37]]) r(BOAT.line, x0, y, x1 - x0, 1);
    r(BOAT.hull, 6, 18, 29, 1);
    r(BOAT.dark, 7, 19, 27, 3);
    r(BOAT.wood, 25, 19, 4, 3);
    r(BOAT.wood, 11, 19, 3, 3);
    if (motor) {
      // Windscreen ahead of whoever steers
      r(BOAT.line, 9, 13, 2, 6);
      r(BOAT.glass, 10, 14, 2, 5);
    }
    person(12, 4, 17);
    // Side
    for (const [y, x0, x1] of [[21, 1, 38], [22, 1, 38], [23, 2, 38], [24, 2, 38], [25, 3, 37], [26, 4, 37], [27, 6, 36], [28, 8, 34]]) {
      r(BOAT.line, x0, y, x1 - x0, 1);
      if (y < 28) r(y < 23 ? BOAT.hull : y < 25 ? BOAT.stripe : BOAT.shade, x0 + 1, y, x1 - x0 - 2, 1);
    }
    r(BOAT.foam, 5, 29, 30, 1);
    if (motor) {
      // Outboard on the stern
      r(BOAT.line, 34, 14, 6, 10);
      r(BOAT.motor, 35, 15, 4, 4);
      r(BOAT.red, 35, 19, 4, 1);
      r(BOAT.line, 36, 24, 2, 7);
      if (rider && frame > 0) for (const [x, y, w] of [[33, 30, 7], [35, 32 + frame, 5], [37, 28 - frame, 3]]) r(BOAT.foam, x, y, w, 2);
      return;
    }
    const tip = 18 + sweep;
    for (let i = 0; i <= 8; i++) r(BOAT.oar, Math.round(19 + ((tip - 19) * i) / 8), 21 + i, 2, 1);
    r(BOAT.oar, tip - 1, 29, 4, 4);
    r(BOAT.foam, tip - 3, 33, 8, 1);
    return;
  }
  const up = dir === 'up';
  /** Half the hull's width on each row, counting from the bow. */
  const half = [2, 4, 6, 7, 8, 9, 10, 10, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 10, 10, 9, 8];
  const row = (i: number) => (up ? 8 + i : 8 + half.length - 1 - i);
  half.forEach((h, i) => {
    const y = row(i);
    r(BOAT.line, 20 - h, y, h * 2, 1);
    if (i > 0 && i < half.length - 1) r(BOAT.hull, 21 - h, y, h * 2 - 2, 1);
    if (i > 3 && i < half.length - 3) r(BOAT.dark, 23 - h, y, h * 2 - 6, 1);
  });
  for (const i of [6, 17]) r(BOAT.wood, 12, Math.min(row(i), row(i + 2)), 16, 3);
  /** At the stern: south when heading north, north when heading south. */
  const engine = () => {
    const y = up ? 26 : 5;
    r(BOAT.line, 16, y, 8, 9);
    r(BOAT.motor, 17, y + 1, 6, 5);
    r(BOAT.red, 17, y + 4, 6, 1);
    if (rider && frame > 0) for (const x of [11, 25]) r(BOAT.foam, x, up ? 33 + (frame % 2) : 4 + (frame % 2), 5, 2);
  };
  if (motor && !up) engine();
  person(12, 6, 17);
  // Side and stern as seen from the south
  half.forEach((h, i) => {
    const y = row(i);
    if (y >= 27) {
      r(BOAT.line, 20 - h, y, h * 2, 1);
      r(y < 29 ? BOAT.hull : BOAT.stripe, 21 - h, y, h * 2 - 2, 1);
    }
  });
  if (motor) {
    if (up) {
      engine();
      r(BOAT.foam, 14, 35, 12, 1);
    }
    return;
  }
  const y = 21 + sweep;
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 8; i++) r(BOAT.oar, s < 0 ? 10 - i : 28 + i, Math.round(20 + ((y - 20) * i) / 8), 2, 2);
    r(BOAT.oar, s < 0 ? 0 : 36, y - 1, 4, 4);
    if (rider && frame > 0) r(BOAT.foam, s < 0 ? 0 : 36, y + 3, 4, 1);
  }
  if (rider && frame > 0) {
    if (up) for (const x of [13, 18, 24]) r(BOAT.foam, x, 33, 3, 1);
    else for (const x of [13, 18, 24]) r(BOAT.foam, x, 6, 3, 1);
  } else r(BOAT.foam, 13, 32, 14, 1);
}
