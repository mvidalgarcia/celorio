/** Original 16×20 characters, all with the same body: what changes is the hair and the clothes. */
import type { Direction } from '../core/actor.ts';

export const CHARACTER = { width: 16, height: 20 };
export const DIRECTIONS: Direction[] = ['down', 'up', 'left', 'right'];
/** Standing, left foot, right foot. */
export const FRAMES = 3;

const LINE = '#302838';
const SHOE = '#483028';

export type Look = {
  /** As shown to the player. */
  name: string;
  /** Tells players apart in the friends list. */
  badge: string;
  skin: string; skinDark: string; hair: string; hairLight: string;
  shirt: string; stripe?: string; trousers: string;
  /** Without one, long hair. */
  beret?: { color: string; light: string };
  /** Short hair. */
  short?: boolean;
  /** A child: same head, shorter body. */
  small?: boolean;
  /** Bare legs below the trousers. */
  shorts?: boolean;
  /** The trousers are a skirt. */
  skirt?: boolean;
  /** Open collar and buttons of a shirt. */
  collar?: string;
  /** Jumper over the shoulders, with its sleeves tied in front. */
  jumper?: { color: string; dark: string };
  /** Sunglasses, pushed up on the hair. */
  shades?: boolean;
  /** Hair in a bun. */
  bun?: boolean;
};

const PALE = { skin: '#f8c8a0', skinDark: '#d89878' };

/** The characters to choose from. Players send the position in this list: add new ones at the end. */
export const LOOKS: Look[] = [
  {
    name: 'Vecino', badge: '#d84048', ...PALE, hair: '#603820', hairLight: '#885030',
    beret: { color: '#284888', light: '#4870b8' }, shirt: '#f8f8f0', stripe: '#d84048', trousers: '#405898',
  },
  { name: 'Vecina', badge: '#30a060', ...PALE, hair: '#a04020', hairLight: '#d06838', shirt: '#40a868', trousers: '#405898' },
  {
    name: 'Surfista', badge: '#2898c8', skin: '#c88858', skinDark: '#a06840', hair: '#e8c050', hairLight: '#f8e088',
    shirt: '#404860', stripe: '#38b0d8', trousers: '#404860',
  },
  {
    name: 'Guaje', badge: '#f0a020', ...PALE, hair: '#c87830', hairLight: '#f0a858', short: true, small: true,
    shirt: '#f8c830', trousers: '#3060b0', shorts: true,
  },
  {
    name: 'Madrileño', badge: '#e87890', skin: '#f0b888', skinDark: '#c88c60', hair: '#482c1c', hairLight: '#8c6040', short: true, shades: true,
    shirt: '#a8d0f0', collar: '#ffffff', jumper: { color: '#f08098', dark: '#c05870' }, trousers: '#d8c090',
  },
  {
    name: 'Güela', badge: '#9068b8', ...PALE, hair: '#c8c8d0', hairLight: '#f0f0f4', short: true, bun: true,
    shirt: '#9068b8', collar: '#d8c8e8', trousers: '#50486c', skirt: true,
  },
];

const DARK = { skin: '#a87048', skinDark: '#805030' };
const TANNED = { skin: '#e8b080', skinDark: '#c08858' };

/** Neighbours out for a walk. They are not for the players to choose. */
export const CROWD: Look[] = ([
  { ...PALE, hair: '#b8b8b8', hairLight: '#d8d8d8', shirt: '#587050', trousers: '#584838', beret: { color: '#383840', light: '#585860' } },
  { ...TANNED, hair: '#302020', hairLight: '#504038', shirt: '#e07080', trousers: '#384060' },
  { ...PALE, hair: '#d8d8d8', hairLight: '#f0f0f0', shirt: '#8868a8', trousers: '#505060' },
  { ...TANNED, hair: '#483020', hairLight: '#684830', shirt: '#3878b0', trousers: '#c8b888', short: true },
  { ...DARK, hair: '#201818', hairLight: '#403030', shirt: '#f0c040', trousers: '#385080', short: true },
  { ...PALE, hair: '#e0b050', hairLight: '#f0d080', shirt: '#f0f0e8', stripe: '#3868a8', trousers: '#c84848' },
  { ...PALE, hair: '#804828', hairLight: '#a86840', shirt: '#404858', trousers: '#303038', short: true },
  { ...TANNED, hair: '#c0c0c0', hairLight: '#e0e0e0', shirt: '#c05040', stripe: '#802828', trousers: '#605040', short: true },
  { ...DARK, hair: '#281818', hairLight: '#483028', shirt: '#48a890', trousers: '#f0e8d8' },
  { ...PALE, hair: '#906040', hairLight: '#b08058', shirt: '#e88838', trousers: '#485878', beret: { color: '#d8d0b8', light: '#f0ecd8' } },
  { ...PALE, hair: '#603820', hairLight: '#906040', shirt: '#e04848', stripe: '#f8f8f0', trousers: '#304070', short: true, small: true, shorts: true },
  { ...TANNED, hair: '#a83828', hairLight: '#d06048', shirt: '#70a848', trousers: '#585068' },
] satisfies Omit<Look, 'name' | 'badge'>[]).map((look) => ({ name: '', badge: '', ...look }));

/** Children at play: two teams, in the colours of Gijón and of Oviedo, and those of the playground. */
export const KIDS: Look[] = ([
  { ...PALE, hair: '#603820', hairLight: '#906040', shirt: '#e03c44', stripe: '#f8f8f0', trousers: '#2c50a0', short: true },
  { ...PALE, hair: '#d8a848', hairLight: '#f0d080', shirt: '#2c58c0', trousers: '#f0f0f0', short: true },
  { ...TANNED, hair: '#302020', hairLight: '#504038', shirt: '#e03c44', stripe: '#f8f8f0', trousers: '#2c50a0' },
  { ...DARK, hair: '#201818', hairLight: '#403030', shirt: '#2c58c0', trousers: '#f0f0f0', short: true },
  { ...PALE, hair: '#b85028', hairLight: '#e08048', shirt: '#e03c44', stripe: '#f8f8f0', trousers: '#2c50a0', short: true },
  { ...TANNED, hair: '#704020', hairLight: '#a06838', shirt: '#2c58c0', trousers: '#f0f0f0' },
  { ...PALE, hair: '#483020', hairLight: '#705038', shirt: '#48b060', trousers: '#303038', short: true },
  { ...PALE, hair: '#906040', hairLight: '#b88858', shirt: '#f0a020', trousers: '#303038', short: true },
  { ...PALE, hair: '#e0b050', hairLight: '#f8dc90', shirt: '#f080a8', trousers: '#6858b0' },
  { ...TANNED, hair: '#382418', hairLight: '#604430', shirt: '#58c0c8', trousers: '#485878', short: true },
  { ...DARK, hair: '#281818', hairLight: '#483028', shirt: '#f8d048', trousers: '#c84858' },
] satisfies Omit<Look, 'name' | 'badge'>[]).map((look) => ({ name: '', badge: '', small: true, shorts: true, ...look }));

export function drawCharacter(
  c: CanvasRenderingContext2D, ox: number, oy: number, dir: Direction, frame: number, look: Look = LOOKS[0],
) {
  const mirror = dir === 'right';
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(ox + (mirror ? CHARACTER.width - x - w : x), oy + y, w, h);
  };
  const side = dir === 'left' || dir === 'right';
  const bob = frame ? 1 : 0;

  // Shadow and legs
  c.fillStyle = 'rgba(32,32,64,.28)';
  c.fillRect(ox + 3, oy + 18, 10, 2);
  if (side) {
    const s = frame === 0 ? 0 : frame === 1 ? 2 : -2;
    r(LINE, 5 - Math.max(0, s), 15, 6 + Math.abs(s), 4);
    r(look.trousers, 6 - Math.max(0, s), 15, 2, 2);
    r(look.trousers, 8 + Math.max(0, -s), 15, 2, 2);
    r(SHOE, 5 - Math.max(0, s), 17, 3, 2);
    r(SHOE, 8 + Math.max(0, -s), 17, 3, 2);
  } else {
    const [l, rr] = frame === 0 ? [4, 4] : frame === 1 ? [4, 2] : [2, 4];
    r(LINE, 4, 15, 4, l);
    r(LINE, 8, 15, 4, rr);
    r(look.trousers, 5, 15, 2, l - 2);
    r(look.trousers, 9, 15, 2, rr - 2);
    r(SHOE, 5, 13 + l, 2, 2);
    r(SHOE, 9, 13 + rr, 2, 2);
  }

  if (look.skirt) {
    r(LINE, 3, 15, 10, 3);
    r(look.trousers, 4, 15, 8, 2);
  } else if (look.shorts)
    if (side) r(look.skin, 6, 16, 4, 1);
    else for (const x of [5, 9]) r(look.skin, x, 16, 2, 1);

  const low = look.small ? 3 : 0;
  const y = bob + low;
  // Body
  const [left, wide] = side ? [5, 6] : [4, 8];
  r(LINE, left - 1, 10 + y, wide + 2, Math.max(3, 6 - y));
  r(look.shirt, left, 10 + y, wide, Math.max(2, 5 - y));
  if (look.stripe) for (const row of [11, 13]) r(look.stripe, left, row + y, wide, 1);
  if (side) r(look.skin, 7 + (frame === 1 ? 1 : frame === 2 ? -1 : 0), 13 + (low ? 1 : 0), 2, 2);
  else {
    r(LINE, 2, 11 + y, 2, low ? 3 : 4);
    r(LINE, 12, 11 + y, 2, low ? 3 : 4);
    const hand = low ? 14 : 13;
    r(look.skin, 3, hand + (frame === 1 ? 0 : bob), 1, 2);
    r(look.skin, 12, hand + (frame === 2 ? 0 : bob), 1, 2);
  }
  if (look.collar && dir !== 'up') {
    const x = side ? 5 : 6;
    r(look.collar, x, 11 + y, side ? 2 : 4, 1);
    if (!side) {
      r(look.skin, 7, 11 + y, 2, 1);
      r(look.collar, 7, 13 + y, 1, 1);
    }
  }

  // Head
  r(LINE, 2, 3 + y, 12, 7);
  r(LINE, 3, 2 + y, 10, 9);
  if (dir === 'down') {
    r(look.hair, 3, 4 + y, 10, 5);
    r(look.skin, 4, 5 + y, 8, 5);
    r(LINE, 5, 6 + y, 1, 2);
    r(LINE, 10, 6 + y, 1, 2);
    r(look.skinDark, 7, 8 + y, 2, 1);
  } else if (dir === 'up') {
    r(look.hair, 3, 4 + y, 10, 6);
  } else {
    r(look.hair, 6, 4 + y, 7, 6);
    r(look.skin, 3, 5 + y, 5, 5);
    r(LINE, 4, 6 + y, 1, 2);
    r(look.skinDark, 9, 6 + y, 2, 2);
  }
  if (look.beret) {
    r(LINE, 3, y, 10, 1);
    r(LINE, 1, 1 + y, 14, 4);
    r(look.beret.color, 2, 1 + y, 12, 3);
    r(look.beret.light, side ? 3 : 4, 1 + y, 5, 1);
    return;
  }
  // Hair
  r(LINE, 4, y, 8, 1);
  r(LINE, 3, 1 + y, 10, 1);
  r(LINE, 2, 2 + y, 12, 2);
  r(look.hair, 4, 1 + y, 8, 1);
  r(look.hair, 3, 2 + y, 10, 3);
  r(look.hairLight, 5, 2 + y, 4, 1);
  if (look.shades) {
    r(LINE, side ? 3 : 4, 3 + y, side ? 7 : 8, 1);
    if (dir !== 'up') for (const x of side ? [3] : [4, 9]) r('#587090', x, 3 + y, 3, 1);
  }
  if (look.bun) {
    const x = side ? 10 : 6;
    r(LINE, x - 1, 0, 6, 2 + y);
    r(look.hair, x, y, 4, 2);
    r(look.hairLight, x + 1, y, 2, 1);
  }
  if (look.jumper) {
    const [x, w] = side ? [5, 6] : [3, 10];
    r(look.jumper.dark, x, 11 + y, w, 1);
    r(look.jumper.color, x, 10 + y, w, 1);
    if (dir === 'down') {
      r(look.jumper.color, 6, 11 + y, 4, 1);
      r(look.jumper.dark, 7, 12 + y, 2, 1);
      r(look.jumper.color, 6, 12 + y, 1, 3);
      r(look.jumper.color, 9, 12 + y, 1, 2);
    } else if (dir === 'up') {
      r(look.jumper.color, 4, 11 + y, 8, 2);
      r(look.jumper.dark, 5, 13 + y, 6, 1);
    }
  }
  if (look.short) return;
  if (dir === 'down')
    for (const [line, x] of [[2, 3], [12, 12]]) {
      r(LINE, line, 9 + y, 2, 4);
      r(look.hair, x, 8 + y, 1, 4);
    }
  else {
    const [x, w] = side ? [9, 4] : [3, 10];
    r(LINE, x - 1, 10 + y, w + 2, 3);
    r(look.hair, x, 8 + y, w, 4);
  }
}
