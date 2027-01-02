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
    '#....u............#', // somebody shopping
    '#.................#',
    '#.gggggg.gggggg...#',
    '#...........u.....#',
    '#.................#',
    '#.vvvvvv.gggggg...#', // fruit
    '#...u.............#',
    '#..........n......#',
    '#bb.......hhhh....#', // baskets and checkout
    '#.................#',
    '################x##',
  ],
};

/** Those who say something when somebody comes near: where they are in the plan, and their phrases. */
export const TALKERS: Record<InteriorKind, { x: number; y: number; says: string[] }[]> = {
  church: [
    { x: 8, y: 6, says: ['La paz sea contigo, fíu.', 'Pasa, pasa, que ta abierta pa toos.', 'Mira pa la bóveda, que tien muncha historia.', 'Apaga’l móvil, anda.'] },
  ],
  chiki: [
    { x: 5, y: 3, says: ['¿Qué te pongo, ho?', '¿Un culín de sidra?', 'Hoy hay fabada, ¡pa chuparse los deos!', 'Siéntate onde quieras, ne.', 'Marchando unos calamarinos.'] },
    { x: 9, y: 3, says: ['¡Marchando!', 'Esi vasu, hasta’l fondu, que se pierde’l gas.', '¿Café solu o con lleche?', 'Hay cabrales, pero avisu: pica.'] },
    { x: 4, y: 5, says: ['Otra ronda, que pago yo… mañana.', 'Aquí llevo dende les once.', '¿Viste’l partíu? Meyor nun hablar.'] },
    { x: 8, y: 5, says: ['La tortilla ta de muerte.', 'Yo vengo pol aire acondicionáu.', 'Ponme lo de siempre.'] },
  ],
  market: [
    { x: 11, y: 12, says: ['¡Buenes! ¿Bolsa vas querer?', '¿Tienes la tarxeta?', 'El pan acaba de llegar, ta calentín.', 'Son tres con cincuenta, guapu.', 'Si nun lo ves, pregúntame, ho.'] },
    { x: 5, y: 5, says: ['¿Ónde pondríen les galletes?', 'Subió too, ¡meca!', 'Vine a por lleche y mira cómo voy.'] },
    { x: 12, y: 8, says: ['¿Estes fabes son de les buenes?', 'Siempre cambien too de sitiu.', 'Cuando haya ofertes de sidra, avísame.'] },
    { x: 4, y: 11, says: ['Estes mazanes son d’aquí, ¿eh?', 'Los tomates, colorinos, colorinos.', 'Nun aprietes la fruta, ho.'] },
  ],
};

export const isFloor = (cell: string) => cell === '.' || cell === 's' || cell === 'x';
