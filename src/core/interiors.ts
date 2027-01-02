/**
 * Plans of the places one can go into, seen from the south like everything else. They are on the map too, below the
 * village and surrounded by darkness, so players in a room see each other there as well.
 * '.' and 's' (a step) are floor, 'x' the way out; anything else is solid: walls, benches, tables...
 */
export type InteriorKind = 'church' | 'chiki' | 'market';
export type Interior = {
  kind: InteriorKind;
  name: string;
  /** Text of the button to go in. */
  enter: string;
  x: number;
  y: number;
  wide: number;
  high: number;
  /** Tile of the way out, inside, and the one in front of the door, in the street. */
  inside: { x: number; y: number };
  outside: { x: number; y: number };
};

const BENCHES = ['#..bbbbb.bbbbb..#', '#...............#'];

export const PLANS: Record<InteriorKind, string[]> = {
  church: [
    ...Array<string>(6).fill('#################'),
    '#####...a...#####', // the priest, behind the altar
    '#####..aaa..#####',
    '#####.......#####',
    '#####sssssss#####',
    '#####sssssss#####',
    '#lllp........lll#', // side altars, and the pulpit beside the arch
    '#...............#',
    '#...............#',
    ...Array.from({ length: 7 }, () => BENCHES).flat(),
    '#cc...........f.#', // confessional and holy water font
    '########x########',
  ],
  chiki: [
    ...Array<string>(3).fill('######################'),
    '#kkkkkkkkkk.#........#', // behind the counter
    '#cccccccccc.#ttt..ttt#',
    '#.o.o.o.o...#........#', // stools
    '#....................#',
    '#....................#',
    '#ttt...ttt..#ttt..ttt#',
    '#...........#........#',
    '#ttt.......p#ttt..ttt#',
    '#####x################',
  ],
  market: [
    ...Array<string>(3).fill('###################'),
    '#.................#',
    '#.gggggg.gggggg...#', // shelves
    '#....s............#',
    '#.................#',
    '#.gggggg.gggggg...#',
    '#...........s.....#',
    '#.................#',
    '#.vvvvvv.gggggg...#', // fruit
    '#...s.............#',
    '#..........n......#',
    '#bb.......hhhh....#', // baskets and checkout
    '#.................#',
    '################x##',
  ],
};

export const isFloor = (cell: string) => cell === '.' || cell === 's' || cell === 'x';
