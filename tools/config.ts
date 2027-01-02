import { Terrain, type BuildingKind, type VehicleKind } from '../src/core/map.ts';

/** Terrain, x, y, width and height. */
type Part = [tile: Terrain, x: number, y: number, wide: number, high: number];

/** Real place of the middle of a tile, for what is laid out looking at the map. */
const spot = (x: number, y: number) => ({ lat: 43.4350172 - ((y + 0.5) * 1.5) / 111132, lon: -4.8104 + ((x + 0.5) * 1.5) / 80838.7 });
/** The house of the gardener and what grows around it, in tiles of the map: kind, x, y, wide and high. */
const GARDENER: [BuildingKind, number, number, number, number][] = [
  ['gardenhouse', 132, 411, 13, 11],
  ['gardenannex', 124, 414, 5, 17],
  // On the street: the fence, the pillar between the gate and the ramp, and the end of the wall
  ['ironfence', 129, 428, 14, 3], ['ironfence', 144, 428, 1, 3], ['ironfence', 149, 428, 3, 3],
  ['gardenvan', 146, 419, 2, 3],
  ['well', 129, 423, 2, 3],
  ['pergola', 129, 418, 3, 4],
  ['juniper', 142, 423, 3, 2],
  ['flowerbed', 140, 422, 5, 1], ['flowerbed', 144, 425, 1, 3], ['flowerbed', 134, 427, 3, 1],
  ['flowerpot', 132, 422, 1, 1], ['flowerpot', 134, 422, 1, 1], ['flowerpot', 136, 422, 1, 1],
  ['crops', 126, 403, 5, 3], ['crops', 126, 407, 5, 3],
  ['bush', 137, 426, 2, 2], ['bush', 129, 412, 2, 2], ['bush', 130, 416, 1, 1],
  ['bush', 133, 403, 1, 1], ['bush', 136, 405, 1, 1], ['bush', 141, 404, 1, 1], ['bush', 145, 407, 1, 1],
  // Beside the ramp, along the wall
  ['bush', 149, 424, 2, 4], ['redbush', 149, 421, 2, 2], ['whitebush', 149, 419, 2, 2],
  // Across the street
  // West of it along the south side: a brick wall, the ruin of another in the field and cars parked (Street View)
  ['brickwall', 104, 435, 10, 1], ['ruinwall', 116, 436, 6, 2],
  ['gravelcar', 115, 434, 3, 1], ['gravelcar', 119, 434, 3, 1], ['gravelcar', 124, 434, 3, 1],
  ['eaveshouse', 128, 436, 8, 7], ['greenfence', 128, 434, 8, 1], ['stonepine', 153, 435, 1, 1],
];

/**
 * The corner plot of El Bosque, house and garden, in tiles of the map like the one above. North of the house there is an
 * orchard, with the tomato plants behind a net; on the street, two citrus trees and one with red leaves on the lawn.
 */
const CORNER: [BuildingKind, number, number, number, number][] = [
  ['cornerhouse', 232, 415, 8, 9],
  ['plumtree', 230, 407, 3, 2], ['fruittree', 234, 407, 2, 2], ['fruittree', 237, 407, 2, 2], ['fruittree', 240, 407, 2, 2],
  ['fruittree', 231, 410, 2, 2], ['fruittree', 234, 410, 2, 2], ['fruittree', 237, 410, 2, 2], ['fruittree', 240, 410, 2, 2],
  ['netting', 230, 412, 5, 2], ['sapling', 236, 413, 1, 1], ['fruittree', 238, 412, 2, 2], ['sapling', 241, 413, 1, 1],
  // Flowers against the house and beside the way in
  ['rosebed', 236, 414, 3, 1], ['rosebed', 241, 418, 1, 2], ['rosebed', 241, 421, 1, 2],
  ['lemontree', 231, 426, 2, 2], ['redtree', 235, 426, 2, 2], ['lemontree', 238, 426, 2, 2], ['lilacbush', 230, 424, 1, 2],
];

/** Real-world area that becomes the map. To grow the game, grow `bounds`. */
/** Columns of the quay of the port: tile, first and last row. Traced from the aerial photo. */
const PORT: [number, number, number][] = ([
  [100, 101, 55, 60], [102, 103, 54, 59], [104, 105, 54, 59], [106, 107, 52, 58], [108, 109, 50, 57], [110, 111, 48, 56],
  [112, 113, 45, 54], [114, 116, 45, 53], [117, 119, 44, 51], [120, 124, 43, 50], [125, 128, 42, 49], [129, 133, 41, 49],
  [134, 134, 41, 48], [135, 139, 42, 49], [140, 140, 43, 49], [141, 141, 45, 49],
] as const).flatMap(([from, to, top, bottom]) => Array.from({ length: to - from + 1 }, (_, i): [number, number, number] => [from + i, top, bottom]));

export const config = {
  // Around the teardrop of El Bosque, traced from the aerial photo in its pixels: 20 per tile, from `origin`
  teardrop: {
    origin: [226, 348],
    // The outlines of OpenStreetMap, moved as the street was when it was straightened
    shift: [-7.8, -2],
    houses: [[563457305, 1313606779], [563457306, 1313606778], [563457288], [563457287], [563457290], [563457291], [563457292]],
    walks: [[[375, 500], [350, 435], [372, 245], [380, 190]], [[490, 500], [478, 430], [445, 262], [432, 200]], [[520, 540], [640, 565], [740, 552], [900, 540]], [[520, 575], [645, 610], [915, 603]], [[520, 600], [555, 700], [590, 732], [805, 795]]],
    drives: [[[500, 545], [530, 420], [690, 280]], [[430, 560], [420, 690], [475, 785], [560, 890], [625, 960]]],
    hedges: [[[270, 150], [197, 492]], [[386, 250], [371, 430]], [[580, 468], [690, 378]], [[648, 520], [870, 452]], [[650, 632], [968, 692]], [[632, 692], [958, 738]], [[565, 742], [815, 892]], [[392, 722], [455, 800]], [[455, 800], [528, 905]], [[450, 25], [720, 172], [900, 300], [1110, 470], [1228, 582], [1180, 720], [1215, 762], [1150, 900]]],
    redHedges: [[[505, 430], [645, 248]], [[655, 592], [895, 578]]],
    trees: [[610, 142, 20], [266, 250, 18], [688, 466, 38], [796, 492, 18], [697, 540, 28], [842, 620, 24], [842, 662, 12], [1000, 722, 30], [776, 742, 18], [470, 768, 28], [512, 822, 22], [1150, 782, 25], [848, 966, 12]],
    // The ground of these plots, without the paths and hedges the common rules had put there
    plots: [[230, 0], [720, 0], [1290, 560], [1200, 1000], [640, 1160], [520, 900], [380, 690], [520, 550], [195, 495]],
  },
  bounds: { south: 43.4275, west: -4.8104, north: 43.4350172, east: -4.80446 },
  metersPerTile: 1.5,
  /** La Rotonda promenade, facing the beach. Snaps to the nearest walkable tile. */
  spawn: { lat: 43.4312, lon: -4.80884 },
  /** Places the debug panel can jump to. */
  places: [
    { name: 'Paseo de La Rotonda', lat: 43.43123, lon: -4.80851 },
    { name: 'Kiosko La Rotonda', lat: 43.43112, lon: -4.80896 },
    { name: 'Iglesia y convento', lat: 43.43117, lon: -4.80705 },
    { name: 'Playa de Palombina', lat: 43.43273, lon: -4.80934 },
    { name: 'El Tábanu', lat: 43.432551, lon: -4.810232 },
    { name: 'Chiringuito Palombina', lat: 43.432056, lon: -4.809263 },
    { name: 'Playa de las Cámaras', lat: 43.43198, lon: -4.80861 },
    { name: 'Playa de los Curas', lat: 43.43185, lon: -4.80667 },
    { name: 'El Bosque', lat: 43.4299, lon: -4.8058 },
    { name: 'Cruz de piedra', lat: 43.4293, lon: -4.80731 },
    { name: 'Casa en ruinas', lat: 43.428518, lon: -4.805529 },
    { name: 'Barrera de El Bosque', lat: 43.428977, lon: -4.805993 },
    { name: 'Hotel A Mares', lat: 43.42892, lon: -4.80943 },
    { name: 'Chiki Bar', lat: 43.427641, lon: -4.809871 },
    { name: 'Parque infantil', lat: 43.427911, lon: -4.80937 },
    { name: 'Cancha polideportiva', lat: 43.428194, lon: -4.809333 },
    { name: 'Puerto de Celorio', lat: 43.434376, lon: -4.808127 },
    { name: 'Torreón del embarcadero', lat: 43.431569, lon: -4.806828 },
    { name: 'Las Cancelas', lat: 43.43112, lon: -4.8103 },
    { name: 'Casa indiana', lat: 43.42955, lon: -4.80941 },
    { name: 'Casa del jardinero', lat: 43.429426, lon: -4.808015 },
    { name: 'Restaurante Villamar', lat: 43.42970, lon: -4.80925 },
    { name: 'Supermercado Peñamesada', lat: 43.42921, lon: -4.80978 },
  ],
  /** Grassy ground that rises above a beach over a cliff of rock: its middle, and how far it reaches, in tiles. */
  headlands: [
    // Under the ruined tower of the beach of Los Curas
    { lat: 43.431515, lon: -4.806773, across: 9.5, deep: 12.5 },
  ],
  /** What stands beside the streets: on the free ground closest to each point, next to the road or to the pavement. */
  furniture: [
    // Camín Ería de Vega, by the old wall
    { kind: 'bins', lat: 43.42918, lon: -4.80865 },
    // The enclosure of the car park of La Rotonda
    { kind: 'bins', lat: 43.43092, lon: -4.80886 },
    // By the supermarket
    { kind: 'stop', lat: 43.42927, lon: -4.80963 },
    { kind: 'litter', lat: 43.42935, lon: -4.80948 },
    { kind: 'litter', lat: 43.43060, lon: -4.80935 },
    { kind: 'litter', lat: 43.42990, lon: -4.80740 },
    { kind: 'litter', lat: 43.42800, lon: -4.80948 },
    { kind: 'seat', lat: 43.43010, lon: -4.80948 },
    { kind: 'seat', lat: 43.42860, lon: -4.80948 },
    { kind: 'seat', lat: 43.42975, lon: -4.80948 },
  ] as { kind: 'bins' | 'stop' | 'litter' | 'seat'; lat: number; lon: number }[],
  /** Cows and sheep in the meadows: around where, and how many. */
  herds: [
    { lat: 43.428734, lon: -4.809556, kind: 'cow', count: 7 },
    { lat: 43.428599, lon: -4.810057, kind: 'cow', count: 4 },
    { lat: 43.430219, lon: -4.809500, kind: 'cow', count: 5 },
    { lat: 43.428694, lon: -4.806828, kind: 'sheep', count: 8 },
    { lat: 43.428194, lon: -4.805455, kind: 'sheep', count: 7 },
    { lat: 43.431299, lon: -4.805975, kind: 'sheep', count: 6 },
  ],
  /** How many groups there are on the sand, and how many people in the water. */
  beach: { sunbathers: 46, bathers: 16 },
  /** Streets some cars go through on their way from one end of the map to another. */
  traffic: [
    { lat: 43.43112, lon: -4.80835 }, // La Rotonda
    { lat: 43.4304, lon: -4.80731 }, // beside the church
    { lat: 43.42975, lon: -4.8082 }, // Ería de la Vega
    { lat: 43.4288, lon: -4.80731 }, // Güengüeyu
  ],
  /** Walks the neighbours take, there and back, between two of the places above. */
  strolls: [
    ['Kiosko La Rotonda', 'Iglesia y convento'],
    ['Paseo de La Rotonda', 'Chiringuito Palombina'],
    ['El Tábanu', 'Paseo de La Rotonda'],
    ['Supermercado Peñamesada', 'Kiosko La Rotonda'],
    ['Supermercado Peñamesada', 'El Bosque'],
    ['Chiki Bar', 'Supermercado Peñamesada'],
    ['Chiki Bar', 'Cruz de piedra'],
    ['Cruz de piedra', 'Iglesia y convento'],
    ['El Bosque', 'Playa de los Curas'],
    ['Playa de Palombina', 'Playa de las Cámaras'],
    ['Puerto de Celorio', 'El Tábanu'],
    ['Casa en ruinas', 'Cruz de piedra'],
    ['Iglesia y convento', 'Torreón del embarcadero'],
    ['Parque infantil', 'Chiki Bar'],
    ['Las Cancelas', 'Playa de Palombina'],
  ] as [string, string][],
  /**
   * Buildings placed by hand, by OpenStreetMap id: straightening stretches the blocks and can leave them away from
   * their street. `kind` is for those OpenStreetMap does not say what they are. The point is the street tile their bottom-right corner faces, as the debug panel shows it.
   */
  pinned: [
    { id: 563457322, lat: 43.42958, lon: -4.80727, wide: 10, high: 9, pavement: false }, // sewage pumping station
    { id: 563457292, lat: 43.42962, lon: -4.80533, wide: 9, high: 6, pavement: false }, // on the slant beside the teardrop
    // Peñamesada supermarket. It really faces the street to the east, but façades are only seen from the south.
    { id: 563485035, lat: 43.429206, lon: -4.808962, wide: 11, high: 12, pavement: true, kind: 'market' },
    { id: 1088896441, lat: 43.427695, lon: -4.809463, wide: 19, high: 9, pavement: false }, // row of houses beside the Chiki Bar
    // The block of flats on Camín Ería de Vega, two tiles narrower to leave room for the way in to its car park
    { id: 563485039, ...spot(121, 426), wide: 12, high: 7, pavement: false },
    // Moved three tiles south, so that the stone pine beside it stands on grass
    { id: 563460987, ...spot(165, 446), wide: 13, high: 7, pavement: false },
    { id: 563457281, lat: 43.428707, lon: -4.805548, wide: 11, high: 9, pavement: false, kind: 'ruin' }, // house without a roof, at the bend of Corrazones street
    { id: 563482554, lat: 43.432702, lon: -4.810150, wide: 13, high: 9, pavement: false, kind: 'tabanu' }, // El Tábanu, over Palombina beach
    // The two houses over the east end of the beach, with their garden walls. They really face it, to the west.
    { id: 563478865, lat: 43.431434, lon: -4.807274, wide: 9, high: 10, pavement: false, kind: 'redhouse' },
    { id: 563478866, lat: 43.431285, lon: -4.807274, wide: 8, high: 10, pavement: false, kind: 'yellowhouse' },
    // Half red, half yellow, over rough stone, beside the ramp to the beach, with its walled yard
    { id: 563478867, lat: 43.431056, lon: -4.807273, wide: 7, high: 9, pavement: false, kind: 'twotone' },
    { id: 1423976878, lat: 43.428896, lon: -4.808554, wide: 13, high: 11, pavement: false }, // Hotel A Mares, on the car park
    // Las Cancelas, with its front garden. It really faces the south-west.
    { id: 563482572, lat: 43.431042, lon: -4.809983, wide: 14, high: 12, pavement: false, kind: 'cancelas' },
  ] as { id: number; lat: number; lon: number; wide: number; high: number; pavement: boolean; kind?: BuildingKind }[],
  /**
   * Streets that must come out horizontal, by the OpenStreetMap ids of their two ends: they slant so little that they
   * look parallel to their neighbours, but too much for the straightening to notice.
   */
  level: [[1607456858, 521632259]] as [number, number][], // El Bosque, from the stone cross
  /**
   * Streets, by OpenStreetMap id, whose last corner goes on the opposite side: the road from the Chiki Bar comes up to
   * the crossroads from the south, so that the bar stands right on the corner, as it does.
   */
  lateTurns: [157511116],
  /**
   * Streets that must come out as one vertical line, by the OpenStreetMap ids of their crossings and ends: the road
   * from the supermarket to La Rotonda, which really runs diagonally, in line with the promenade.
   */
  upright: [
    { lon: -4.808925, nodes: [405554980, 405555052, 405555054, 521632234, 521603998, 504038439] },
    // Small streets that start from it, so they stay as far from it as they are
    { lon: -4.808721, nodes: [5440667820, 5440667819, 12158745797, 12158745796] },
    { lon: -4.808535, nodes: [12158745794, 12158745795] },
    { lon: -4.807793, nodes: [521604000] },
    // Lower half of Güengüeyu: it really comes down diagonally, and leaves no room for the houses beside the court
    { lon: -4.807236, nodes: [1607456858, 9975492513, 521603974, 521603966] },
    // Caleya Dibujante Falo, straight down from the street beside the playground
    { lon: -4.808795, nodes: [1695936123, 1695936162] },
  ],
  /**
   * Streets that do not follow the grid, between two crossings given by their OpenStreetMap ids: the tiles they turn
   * at, with 45° diagonals, and the one where the last crossing goes.
   */
  bends: [
    // Corrazones street, from the way into El Bosque down to the bend of the house in ruins, and on to the next crossing
    { from: 521632259, to: 521632271, by: [[43.429085, -4.805845], [43.428842, -4.805511]], end: [43.428802, -4.805511] },
    { from: 521632271, to: 504038486, by: [[43.428599, -4.805511], [43.428221, -4.804991]] },
    // From the square of the church straight down to the beach
    { from: 521632296, to: 521632297, by: [[43.431042, -4.807422], [43.430907, -4.807236]] },
  ] as { from: number; to: number; by: [number, number][]; end?: [number, number] }[],
  /** Areas whose roads and steps are paved with small slabs, from their top-left tile: the ramp from the beach to the church. */
  slabs: [{ lat: 43.431474, lon: -4.807459, wide: 14, high: 44 }],
  /** Streets with a pavement on both sides and street lamps, by OpenStreetMap id: the one from the supermarket to La Rotonda, and on to the beach. */
  pavements: [363467721, 34993312, 42031208],
  /** What is around these points, given where they really are, moves this many tiles to the east. */
  shifted: [
    {
      east: 35, // houses beside that road, all together: only the field behind them gets narrower
      points: [
        [43.429881, -4.809315],
        [43.429922, -4.808962],
        [43.429908, -4.808609],
        [43.429652, -4.809277],
        [43.429692, -4.808906],
        [43.42949, -4.808981],
        [43.429409, -4.808684],
        [43.429328, -4.808906],
        [43.429139, -4.809277],
        [43.428991, -4.809352],
        [43.428842, -4.809389],
        [43.428815, -4.808906],
        [43.428505, -4.80937],
      ],
    },
    { east: 24, points: [[43.428883, -4.808405], [43.42891, -4.808071]] }, // the last ones before El Bosque
    {
      east: 36, // flats beside the car park and the court, with their pool, and whatever else is along that stretch of road
      points: [
        [43.428464, -4.809055],
        [43.428437, -4.808906],
        [43.428532, -4.808721],
        [43.428194, -4.809407],
        [43.428194, -4.80924],
        [43.428275, -4.809166],
        [43.428113, -4.808906],
        [43.427965, -4.809055],
        [43.427965, -4.808869],
        [43.427965, -4.808647],
        [43.427924, -4.809407],
        [43.427654, -4.809092],
      ],
    },
    {
      east: 31, // terraced houses next to them
      points: [
        [43.427951, -4.808461],
        [43.427951, -4.80822],
        [43.427992, -4.807979],
      ],
    },
  ] as { east: number; points: [number, number][] }[],
  /** Buildings with their own drawing that stand where OpenStreetMap says, by its ids. */
  drawn: { 563480084: 'rotonda' } as Record<number, BuildingKind>,
  /** Rows of terraced houses. */
  terraced: [
    563480085, 563480086, 563480087, 563480088, 563480089, 563480090, // Los Castros
    563480080, 563480081, 563480082, 563480083, 563483787, 563483788, // Llagu de Mesto
    563460986, 563457280, 563457282, 563457283, 1088896441, 563593611, 563480077, 563480076,
  ],
  /** Buildings with paving instead of grass to their north and west, up to the street, by OpenStreetMap id. */
  aprons: [563480084], // the curved one of La Rotonda
  /**
   * Houses of this street are drawn larger than their walls in OpenStreetMap: with their eaves and porches, from the
   * air they almost touch each other. Those of `below` tiles or more are left as they are.
   */
  roomy: { street: 'Urbanización El Bosque', wide: 1.2, high: 1.4, below: 60 },
  /**
   * Things missing from OpenStreetMap. The point is their top-left tile, as the debug panel shows it.
   * `pavement`: rows of paving in front of them.
   */
  added: [
    // Around the pumping station: the recycling containers, cars on the gravel, the grey hut, the poles and the islet
    { kind: 'recycling', ...spot(165, 402), wide: 3, high: 2 },
    { kind: 'whitecar', ...spot(165, 405), wide: 3, high: 2 },
    { kind: 'gravelcar', ...spot(165, 408), wide: 3, high: 2 },
    { kind: 'shed', ...spot(155, 396), wide: 2, high: 4 },
    { kind: 'pole', ...spot(168, 409), wide: 1, high: 1 },
    { kind: 'pole', ...spot(168, 425), wide: 1, high: 1 },
    { kind: 'islet', ...spot(173, 402), wide: 3, high: 3 },
    // The teardrop of El Bosque: two bins beside its island, and a lamp on each side of the bulb
    { kind: 'greybins', ...spot(251, 377), wide: 2, high: 1 },
    // The two tall cypresses behind the fence to the east (Street View)
    { kind: 'cypress', ...spot(262, 373), wide: 1, high: 2 },
    { kind: 'cypress', ...spot(263, 373), wide: 1, high: 2 },
    { kind: 'lamp', ...spot(248, 383), wide: 1, high: 1 },
    { kind: 'lamp', ...spot(258, 381), wide: 1, high: 1 },
    { kind: 'cross', lat: 43.42915, lon: -4.8072, wide: 3, high: 3 }, // where El Bosque and Güengüeyu streets split
    { kind: 'kiosk', lat: 43.431245, lon: -4.809055, wide: 6, high: 4, pavement: 2 }, // La Rotonda, across from the stairs to the beach
    { kind: 'hoguera', lat: 43.431015, lon: -4.807106, wide: 1, high: 1 }, // in the church square
    // Tall trees behind the beach, which shade the sand
    { kind: 'talltree', lat: 43.431069, lon: -4.808034, wide: 1, high: 1 },
    { kind: 'talltree', lat: 43.431069, lon: -4.807904, wide: 1, high: 1 },
    { kind: 'talltree', lat: 43.431069, lon: -4.807774, wide: 1, high: 1 },
    { kind: 'talltree', lat: 43.431069, lon: -4.807645, wide: 1, high: 1 },
    { kind: 'talltree', lat: 43.431069, lon: -4.807533, wide: 1, high: 1 },
    // The old wall on the other side of the street, in stretches
    { kind: 'rampart', lat: 43.431002, lon: -4.808034, wide: 5, high: 3 },
    { kind: 'rampart', lat: 43.431002, lon: -4.807941, wide: 5, high: 3 },
    { kind: 'rampart', lat: 43.431002, lon: -4.807849, wide: 5, high: 3 },
    { kind: 'rampart', lat: 43.431002, lon: -4.807756, wide: 5, high: 3 },
    { kind: 'rampart', lat: 43.431002, lon: -4.807663, wide: 5, high: 3 },
    { kind: 'rampart', lat: 43.431002, lon: -4.80757, wide: 5, high: 3 },
    // Loose bushes in the grass beside the flagstones of Isla de Cuba, with no railing
    { kind: 'hydrangea', lat: 43.428221, lon: -4.807292, wide: 1, high: 1 },
    { kind: 'hydrangea', lat: 43.428194, lon: -4.807292, wide: 1, high: 1 },
    { kind: 'hydrangea', lat: 43.428127, lon: -4.807292, wide: 1, high: 1 },
    { kind: 'hydrangea', lat: 43.428113, lon: -4.807292, wide: 1, high: 1 },
    { kind: 'hydrangea', lat: 43.428032, lon: -4.807292, wide: 1, high: 1 },
    { kind: 'hydrangea', lat: 43.427965, lon: -4.807292, wide: 1, high: 1 },
    { kind: 'hydrangea', lat: 43.427924, lon: -4.807292, wide: 1, high: 1 },
    // Hydrangeas along the ramp up to the church
    { kind: 'hydrangea', lat: 43.431002, lon: -4.807459, wide: 2, high: 2 },
    { kind: 'hydrangea', lat: 43.430975, lon: -4.807422, wide: 2, high: 2 },
    { kind: 'hydrangea', lat: 43.430948, lon: -4.807385, wide: 2, high: 2 },
    { kind: 'hydrangea', lat: 43.430921, lon: -4.807348, wide: 2, high: 2 },
    // Palombina beach bar. It really backs onto the hillside, but façades are only seen from the south.
    // Palombina beach bar: it serves towards the sea, to the north, so what is seen is its back
    { kind: 'beachbar', lat: 43.432068, lon: -4.809315, wide: 6, high: 3 },
    { kind: 'table', lat: 43.432095, lon: -4.809315, wide: 1, high: 1 },
    { kind: 'table', lat: 43.432095, lon: -4.809277, wide: 1, high: 1 },
    { kind: 'table', lat: 43.432095, lon: -4.809240, wide: 1, high: 1 },
    // Goals of the court, with a hoop over them
    { kind: 'northgoal', lat: 43.428356, lon: -4.808684, wide: 3, high: 2 },
    { kind: 'southgoal', lat: 43.428059, lon: -4.808684, wide: 3, high: 2 },
    // Playground below the court
    { kind: 'playground', lat: 43.427992, lon: -4.808739, wide: 7, high: 5 },
    { kind: 'springer', lat: 43.427911, lon: -4.808665, wide: 1, high: 1 },
    { kind: 'bench', lat: 43.428019, lon: -4.808739, wide: 2, high: 1 },
    { kind: 'bench', lat: 43.428019, lon: -4.808647, wide: 2, high: 1 },
    // Chiki Bar, which OpenStreetMap has as part of the row of houses beside it. It really faces the road, to the south-east.
    { kind: 'chiki', lat: 43.427803, lon: -4.809389, wide: 11, high: 8 },
    { kind: 'awning', lat: 43.427695, lon: -4.809426, wide: 4, high: 3 },
    { kind: 'awning', lat: 43.427695, lon: -4.809222, wide: 4, high: 3 },
    { kind: 'table', lat: 43.427681, lon: -4.809333, wide: 1, high: 1 },
    { kind: 'table', lat: 43.427654, lon: -4.809333, wide: 1, high: 1 },
    { kind: 'table', lat: 43.427668, lon: -4.809259, wide: 1, high: 1 },
    { kind: 'westwall', lat: 43.427641, lon: -4.809426, wide: 6, high: 2 },
    { kind: 'eastwall', lat: 43.427641, lon: -4.809259, wide: 6, high: 2 },
    // Its dining room, closed with windows, and the fenced corner at the crossroads
    { kind: 'diningroom', lat: 43.427803, lon: -4.809185, wide: 8, high: 8 },
    { kind: 'slats', lat: 43.427816, lon: -4.809036, wide: 4, high: 5 },
    { kind: 'parasol', lat: 43.427681, lon: -4.809148, wide: 2, high: 2 },
    { kind: 'table', lat: 43.427681, lon: -4.809092, wide: 1, high: 1 },
    { kind: 'table', lat: 43.427641, lon: -4.809092, wide: 1, high: 1 },
    // Way into El Bosque: the barrier is up, on one side of the street, and the sign on the other
    { kind: 'barrier', lat: 43.429274, lon: -4.805808, wide: 1, high: 5 },
    { kind: 'noentry', lat: 43.429247, lon: -4.805882, wide: 1, high: 3 },
    // Terrace of El Tábanu
    { kind: 'parasol', lat: 43.432662, lon: -4.810354, wide: 2, high: 2 },
    { kind: 'parasol', lat: 43.432662, lon: -4.810261, wide: 2, high: 2 },
    { kind: 'parasol', lat: 43.432662, lon: -4.810168, wide: 2, high: 2 },
    { kind: 'parasol', lat: 43.432837, lon: -4.810112, wide: 2, high: 2 },
    { kind: 'parasol', lat: 43.432756, lon: -4.810112, wide: 2, high: 2 },
    { kind: 'table', lat: 43.432675, lon: -4.810298, wide: 1, high: 1 },
    { kind: 'table', lat: 43.432675, lon: -4.810205, wide: 1, high: 1 },
    { kind: 'table', lat: 43.432797, lon: -4.810094, wide: 1, high: 1 },
    { kind: 'table', lat: 43.432702, lon: -4.810094, wide: 1, high: 1 },
    // Wall around the grounds of the convent, with the gate that opens on the square, to the west
    { kind: 'sidewall', lat: 43.430786, lon: -4.806754, wide: 1, high: 6 },
    { kind: 'portal', lat: 43.430705, lon: -4.806754, wide: 2, high: 4 },
    { kind: 'sidewall', lat: 43.430651, lon: -4.806754, wide: 1, high: 9 },
    // Trees of the square: one in the middle, within a ring of stones, and the rest along the walls
    { kind: 'planter', lat: 43.430813, lon: -4.807106, wide: 3, high: 3 },
    { kind: 'talltree', lat: 43.430732, lon: -4.806791, wide: 1, high: 1 },
    { kind: 'talltree', lat: 43.430543, lon: -4.806643, wide: 1, high: 1 },
    { kind: 'talltree', lat: 43.430543, lon: -4.806865, wide: 1, high: 1 },
    { kind: 'talltree', lat: 43.430543, lon: -4.807032, wide: 1, high: 1 },
    { kind: 'talltree', lat: 43.430610, lon: -4.807144, wide: 1, high: 1 },
    // The narrow way between the chalets and the street it starts from: cars in a row, street lamps and its iron gate
    { kind: 'parked', lat: 43.430273, lon: -4.807199, wide: 2, high: 3 },
    { kind: 'parked', lat: 43.430219, lon: -4.807199, wide: 2, high: 3 },
    { kind: 'parked', lat: 43.430178, lon: -4.807199, wide: 2, high: 3 },
    { kind: 'parked', lat: 43.430084, lon: -4.807199, wide: 2, high: 3 },
    { kind: 'lamp', lat: 43.430286, lon: -4.807162, wide: 1, high: 1 },
    { kind: 'lamp', lat: 43.430124, lon: -4.807162, wide: 1, high: 1 },
    { kind: 'lamp', lat: 43.430421, lon: -4.807199, wide: 1, high: 1 },
    { kind: 'wicket', lat: 43.430030, lon: -4.807144, wide: 1, high: 1 },
    { kind: 'lamp', lat: 43.431096, lon: -4.807478, wide: 1, high: 1 },
    // Terrace of the Hotel A Mares
    { kind: 'parasol', lat: 43.429018, lon: -4.808851, wide: 2, high: 2 },
    { kind: 'parasol', lat: 43.428964, lon: -4.808851, wide: 2, high: 2 },
    { kind: 'table', lat: 43.428977, lon: -4.808851, wide: 1, high: 1 },
    { kind: 'table', lat: 43.428991, lon: -4.808814, wide: 1, high: 1 },
    { kind: 'table', lat: 43.428923, lon: -4.808851, wide: 1, high: 1 },
    { kind: 'table', lat: 43.428937, lon: -4.808814, wide: 1, high: 1 },
    // The house of the emigrant who came back from America, and the restaurant Villamar behind it with its terrace
    { kind: 'indiana', lat: 43.429719, lon: -4.808795, wide: 8, high: 12 },
    { kind: 'villamar', lat: 43.429746, lon: -4.808628, wide: 11, high: 10 },
    { kind: 'parasol', lat: 43.429598, lon: -4.808628, wide: 2, high: 2 },
    { kind: 'parasol', lat: 43.429598, lon: -4.808517, wide: 2, high: 2 },
    { kind: 'table', lat: 43.429584, lon: -4.808591, wide: 1, high: 1 },
    { kind: 'table', lat: 43.429598, lon: -4.808554, wide: 1, high: 1 },
    { kind: 'table', lat: 43.429584, lon: -4.808480, wide: 1, high: 1 },
    { kind: 'table', lat: 43.429746, lon: -4.808832, wide: 1, high: 1 },
    ...[...GARDENER, ...CORNER].map(([kind, x, y, wide, high]) => ({ kind, ...spot(x, y), wide, high })),
    // Ruined tower of the old landing place, on the grass above the beach. It really faces the sea, to the north
    { kind: 'keep', lat: 43.431636, lon: -4.806828, wide: 6, high: 8 },
    // The port: the white house of the sailing club, what stands on the quay and the boats pulled out on trailers
    ...([
      ['harbourhouse', 113, 45, 5, 4],
      ['dinghy', 119, 44, 3, 2], ['dinghy', 123, 43, 3, 2], ['dinghy', 126, 43, 3, 2], ['dinghy', 130, 42, 3, 2], ['dinghy', 136, 43, 3, 2],
      ['dinghy', 101, 58, 3, 2],
      ['boatrack', 100, 53, 3, 2], ['bluerack', 110, 48, 2, 1],
      ['davit', 138, 52, 2, 3], ['bollard', 118, 51, 1, 1], ['bollard', 140, 56, 1, 1], ['bollard', 141, 49, 1, 1],
      ['lamp', 105, 53, 1, 1], ['lamp', 141, 45, 1, 1],
      ['buoy', 126, 61, 1, 1],
    ] as const).map(([kind, x, y, wide, high]) => ({ kind, ...spot(x, y), wide, high })),
  ] as { kind: BuildingKind; lat: number; lon: number; wide: number; high: number; pavement?: number }[],
  /** Paved terraces around a building, from their top-left tile. */
  terraces: [
    { lat: 43.432095, lon: -4.809333, wide: 8, high: 2 }, // Palombina beach bar, between its counter and the promenade
    { lat: 43.432891, lon: -4.810150, wide: 4, high: 20 }, // El Tábanu: beside the beach, from the street
    { lat: 43.432702, lon: -4.810391, wide: 13, high: 6 }, // and in front of the house
    { lat: 43.427695, lon: -4.809426, wide: 25, high: 6 }, // Chiki Bar, from its door to the road and the crossroads
  ],
  /**
   * Corners redrawn tile by tile after the aerial photo, as [terrain, x, y, wide, high]: the gravel south of the pumping
   * station, the islet in the mouth of the street to El Bosque and the old wall to the south.
   */
  patches: [
    ['d', 162, 402, 7, 8], ['g', 168, 409, 1, 1],
    ['i', 173, 402, 3, 3],
    ['#', 168, 411, 1, 11],
  ] as [string, number, number, number, number][],
  /** Hedges between the gardens around the teardrop, from end to end; straight, along the grid. */
  hedges: [
    [[43.43019, -4.805734], [43.43008, -4.805734]],
    [[43.43021, -4.805604], [43.43007, -4.805604]],
    [[43.43007, -4.805381], [43.43003, -4.805381]],
    [[43.42996, -4.805530], [43.42996, -4.805251]],
    [[43.42992, -4.805548], [43.42992, -4.805233]],
    [[43.42989, -4.805548], [43.42989, -4.805325]],
    [[43.42981, -4.805585], [43.42981, -4.805344]],
    [[43.42980, -4.805530], [43.42967, -4.805530]],
  ] as [[number, number], [number, number]][],
  /**
   * Areas where the promenade stands above the beach: a railing runs along it, and the only ways down are the stairs.
   * Like everything below, from their top-left tile.
   */
  railed: [
    { lat: 43.432891, lon: -4.810075, wide: 3, high: 21 }, // terrace of El Tábanu, on the beach side
    { lat: 43.432621, lon: -4.810391, wide: 17, high: 1 }, // and on the garden side
    { lat: 43.432149, lon: -4.809333, wide: 11, high: 1 }, // the platform; its west end is level with the sand of Palombina
    { lat: 43.432135, lon: -4.809148, wide: 16, high: 19 }, // from there to the bend
    { lat: 43.431893, lon: -4.808888, wide: 36, high: 51 }, // beach of Las Cámaras, down to the end of La Rotonda
    { lat: 43.431245, lon: -4.80822, wide: 9, high: 12 }, // and around it, to the street
  ],
  /** Stairs down to the beach, heading north, or east if `across`. Those with a `landing` start from a street on their left. */
  stairs: [
    { lat: 43.431326, lon: -4.808869, wide: 3, high: 6, landing: 0 }, // corner of La Rotonda
    { lat: 43.431609, lon: -4.808869, wide: 2, high: 5, landing: 2 }, // halfway along the walk
    { lat: 43.432729, lon: -4.810075, wide: 3, high: 2, landing: 0, across: true }, // from Palombina up to El Tábanu
  ] as { lat: number; lon: number; wide: number; high: number; landing: number; across?: boolean }[],
  /**
   * Places laid out by hand instead of as OpenStreetMap has them (`instead`, by id). Each part is a rectangle of
   * terrain in tiles, from the top-left tile of the place; the later ones go over the earlier ones.
   */
  layouts: [
    {
      // OpenStreetMap has the blue and white house and the Villamar as one building. The yard of the restaurant, and the
      // wall around the long garden, which opens in front of the house
      lat: 43.429787, lon: -4.808851,
      instead: [563485042],
      parts: [
        [Terrain.Grass, 1, 5, 22, 12],
        [Terrain.Square, -1, 1, 13, 4],
        [Terrain.Square, 11, 1, 1, 16],
        [Terrain.Square, 11, 13, 12, 4],
        [Terrain.Wall, 0, 5, 1, 39],
        [Terrain.Wall, 0, 43, 6, 1],
        [Terrain.Wall, 8, 43, 15, 1],
      ],
    },
    {
      // The garden of the gardener: mown lawn within its wall, the ramp for the car and the path, which goes from the
      // gate to the door and on to the annex
      ...spot(123, 400),
      // The long house that OpenStreetMap has west of it is the annex, which the straight streets had pushed aside
      instead: [563477894, 563457284, 563485038],
      parts: [
        [Terrain.Grass, 1, 0, 28, 31],
        [Terrain.Wall, 0, 0, 29, 1],
        [Terrain.Wall, 0, 0, 1, 31],
        [Terrain.Wall, 28, 0, 1, 31],
        [Terrain.Concrete, 22, 9, 4, 22],
        [Terrain.Concrete, 20, 27, 1, 4],
        [Terrain.Concrete, 19, 26, 1, 2],
        [Terrain.Concrete, 18, 25, 1, 2],
        [Terrain.Concrete, 16, 25, 3, 1],
        [Terrain.Concrete, 12, 24, 5, 1],
        [Terrain.Concrete, 15, 22, 1, 3],
        [Terrain.Concrete, 10, 25, 3, 1],
        [Terrain.Concrete, 7, 26, 4, 1],
        [Terrain.Concrete, 6, 27, 2, 1],
        [Terrain.Wood, 8, 2, 2, 2],
        [Terrain.Wood, 17, 2, 2, 2],
        // East of it, an empty field behind its wall (aerial photo)
        [Terrain.Grass, 29, 0, 11, 30],
        [Terrain.Wall, 29, 30, 12, 1],
        [Terrain.Wall, 40, 0, 1, 30],
      ],
    },
    {
      // The corner plot of El Bosque: white lattice on stone along both streets and the one to the north, with the
      // pavement outside; a gate on foot and another for the car, both on the east
      ...spot(228, 405),
      instead: [563457314],
      parts: [
        [Terrain.Grass, 0, 1, 15, 24],
        [Terrain.Pavement, 2, 0, 14, 1],
        [Terrain.Pavement, 2, 25, 14, 1],
        [Terrain.Pavement, 15, 0, 1, 26],
        [Terrain.Wall, 1, 0, 1, 1],
        [Terrain.GardenWall, 1, 1, 1, 9],
        [Terrain.Wall, 1, 10, 1, 16],
        [Terrain.GardenWall, 2, 1, 13, 1],
        [Terrain.GardenWall, 2, 24, 13, 1],
        [Terrain.GardenWall, 14, 1, 1, 24],
        [Terrain.Gate, 14, 10, 1, 2],
        [Terrain.Concrete, 12, 10, 2, 2],
        [Terrain.Paved, 12, 15, 3, 1],
        [Terrain.Paved, 12, 15, 1, 5],
        [Terrain.Paved, 7, 19, 5, 1],
      ],
    },
    {
      // The way in to the house with deep eaves, across the street from the gardener
      ...spot(130, 434),
      instead: [],
      parts: [[Terrain.Concrete, 6, 0, 1, 9], [Terrain.Concrete, 0, 9, 7, 1]],
    },
    {
      // Car park inside the blocks of flats of Camín Ería de Vega, and the way in from the street (aerial, Street View)
      ...spot(115, 398),
      instead: [],
      parts: [[Terrain.Parking, 0, 0, 8, 21], [Terrain.Parking, 6, 21, 2, 12]],
    },
    {
      // Tall trimmed hedge over the stone wall of the white house at the east end, and ivy by the brick wall at the west
      ...spot(100, 434),
      // The shed OpenStreetMap has in the field is the ruin
      instead: [563485037],
      parts: [[Terrain.Hedge, 0, 1, 4, 1], [Terrain.Wall, 55, 0, 10, 1], [Terrain.Hedge, 55, 1, 10, 1]],
    },
    {
      // The ramp down to the beach, right at the end of the diagonal, and the garden fence of the yellow house
      lat: 43.431285, lon: -4.807515,
      instead: [],
      parts: [
        [Terrain.Sand, 0, 0, 5, 12],
        [Terrain.Paved, 3, 12, 3, 5],
        [Terrain.Fence, 5, 0, 1, 12],
        [Terrain.GardenWall, 6, 4, 8, 1],
        [Terrain.Gate, 8, 4, 2, 1],
      ],
    },
    {
      // Street from the square to El Bosque, with its pavement and the garden walls; halfway, a narrow way between two chalets
      lat: 43.430880, lon: -4.807273,
      instead: [],
      parts: [
        [Terrain.Asphalt, 1, 0, 3, 63],
        [Terrain.Pavement, 4, 26, 1, 18],
        [Terrain.Parking, 4, 44, 2, 19],
        [Terrain.Pavement, 6, 44, 1, 19],
        [Terrain.Pavement, 4, 63, 13, 1],
        [Terrain.Pavement, 4, 64, 3, 1],
        [Terrain.GardenWall, 7, 44, 1, 19],
        [Terrain.GardenWall, 7, 62, 10, 1],
        [Terrain.GardenWall, 7, 64, 10, 1],
        [Terrain.Hedge, 8, 50, 1, 11],
      ],
    },
    {
      // Square in front of the convent, full of cars, and the wall that closes the grounds, with its drive inside
      lat: 43.431096, lon: -4.807255,
      instead: [1313606790, 1313606793],
      parts: [
        [Terrain.Grass, 13, 55, 1, 4],
        [Terrain.Grass, 44, 55, 1, 4],
        [Terrain.Grass, 16, 56, 11, 1],
        [Terrain.Grass, -5, 5, 5, 1],
        [Terrain.Grass, -4, 6, 4, 1],
        [Terrain.Grass, -3, 7, 3, 1],
        [Terrain.Grass, -2, 8, 2, 1],
        [Terrain.Grass, -1, 9, 1, 1],
        [Terrain.Square, 3, 0, 14, 10],
        [Terrain.Asphalt, 3, 10, 14, 32],
        [Terrain.Asphalt, 17, 23, 10, 19],
        [Terrain.Grass, 27, 23, 11, 20],
        [Terrain.SideParking, 14, 10, 3, 12],
        [Terrain.Parking, 19, 23, 6, 3],
        [Terrain.Parking, 15, 39, 6, 3],
        [Terrain.Parking, 23, 39, 4, 3],
        [Terrain.Wall, 4, 42, 24, 1],
        [Terrain.Wall, 4, 42, 1, 18],
        [Terrain.Wall, 4, 59, 82, 1],
        [Terrain.Wall, 51, 0, 50, 1],
        [Terrain.Asphalt, 28, 21, 36, 2],
        [Terrain.Asphalt, 29, 30, 13, 2],
        [Terrain.Asphalt, 42, 23, 2, 10],
      ],
    },
    {
      // The beach reaches almost to the street, with only a fence and a strip of grass between them
      lat: 43.431339, lon: -4.808591,
      instead: [],
      parts: [
        [Terrain.Sand, 0, 0, 60, 5],
        [Terrain.Sand, 13, 5, 47, 2],
        [Terrain.Sand, 20, 7, 40, 2],
        [Terrain.Sand, 21, 9, 39, 3],
        [Terrain.Sand, 22, 12, 37, 2],
        [Terrain.Sand, 23, 14, 36, 1],
        [Terrain.Sand, 24, 15, 35, 1],
        [Terrain.Sand, 25, 16, 34, 2],
        [Terrain.Sand, 26, 18, 33, 1],
        [Terrain.Grass, 26, 19, 35, 2],
        [Terrain.Fence, 26, 19, 35, 1],
        [Terrain.Grass, 29, 24, 32, 1],
      ],
    },
    {
      // Rocks at the foot of the ruined tower
      lat: 43.431623, lon: -4.806902,
      instead: [],
      parts: [
        [Terrain.Boulder, 1, 0, 1, 2],
        [Terrain.Boulder, 0, 2, 2, 1],
        [Terrain.Boulder, 8, 1, 1, 2],
        [Terrain.Boulder, 9, 2, 1, 1],
      ],
    },
    {
      // Port: the road along the cliff opens into a concrete quay that curves round the little harbour. Absolute tiles
      ...spot(0, 0),
      instead: [],
      parts: [
        ...PORT.map(([x, , bottom]): Part => [Terrain.Sea, x, bottom + 1, 1, 72 - bottom]),
        [Terrain.Sea, 142, 55, 15, 18],
        // The headland: cliff behind the quay and the rocks that close its point
        ...PORT.filter(([x]) => x >= 107).map(([x, top]): Part => [Terrain.Rock, x, top - (x >= 136 ? 4 : 2), 1, x >= 136 ? 4 : 2]),
        [Terrain.Rock, 142, 44, 3, 11],
        [Terrain.Rock, 145, 48, 4, 7],
        [Terrain.Rock, 149, 51, 4, 3],
        ...PORT.map(([x, top, bottom]): Part => [Terrain.Concrete, x, top, 1, bottom - top + 1]),
        // The short square pier
        [Terrain.Concrete, 135, 50, 6, 7],
        // The slipway, in the hollow of the curve
        [Terrain.Slip, 110, 54, 6, 6],
      ],
    },
    {
      lat: 43.428869, lon: -4.808888,
      instead: [42030422, 42030420, 1313606761, 143308421],
      parts: [
        // Upper car park, along its street
        [Terrain.Grass, 0, 0, 44, 10],
        [Terrain.Square, 3, 0, 1, 10],
        [Terrain.Asphalt, 4, 0, 40, 10],
        [Terrain.Parking, 4, 0, 40, 3],
        [Terrain.Parking, 7, 7, 34, 3],
        ...[19, 31].flatMap((x): Part[] => [[Terrain.Grass, x, 7, 2, 3], [Terrain.Wood, x, 8, 2, 2]]),
        // Lower car park, down to the court
        [Terrain.Grass, 0, 13, 22, 62],
        [Terrain.Square, 3, 13, 1, 62],
        [Terrain.Asphalt, 4, 13, 18, 25],
        [Terrain.SideParking, 4, 16, 3, 20],
        [Terrain.SideParking, 10, 16, 6, 20],
        [Terrain.SideParking, 19, 16, 3, 20],
        // Court
        [Terrain.Square, 4, 38, 1, 37],
        [Terrain.Pitch, 5, 38, 15, 24],
        // Playground, with trees on its far side
        [Terrain.Square, 5, 63, 14, 11],
        [Terrain.Rubber, 7, 64, 10, 9],
        ...[64, 68, 72].map((y): Part => [Terrain.Wood, 19, y, 2, 2]),
        // Trees along the road
        ...[2, 16, 24, 32, 40, 48, 56, 64].map((y): Part => [Terrain.Wood, 1, y, 2, 2]),
        // and between the court and the flats
        ...[42, 46, 50, 54].map((y): Part => [Terrain.Wood, 21, y, 2, 2]),
      ],
    },
    {
      // Terrace of the Hotel A Mares, within a low wall, with its way out to the car park
      lat: 43.429045, lon: -4.808869,
      instead: [],
      parts: [
        [Terrain.Square, 0, 0, 4, 13],
        [Terrain.Square, 4, 11, 13, 2],
        [Terrain.Wall, 0, 12, 6, 1],
        [Terrain.Wall, 10, 12, 8, 1],
        [Terrain.Wall, 17, 0, 1, 12],
        [Terrain.Square, 6, 13, 4, 3],
      ],
    },
    {
      // Cloister of the convent, with its paths and its trees, and the gardens in front
      lat: 43.431123, lon: -4.806791,
      instead: [],
      parts: [
        [Terrain.Paved, 6, 2, 2, 12],
        [Terrain.Paved, 1, 8, 12, 2],
        [Terrain.Wood, 8, 4, 2, 2],
        [Terrain.Wood, 8, 10, 2, 2],
        [Terrain.Wood, 2, 10, 2, 2],
        [Terrain.Wood, 22, 26, 2, 2],
        [Terrain.Wood, 26, 28, 2, 2],
        [Terrain.Wood, 30, 26, 2, 2],
        [Terrain.Wood, 22, 34, 2, 2],
        [Terrain.Wood, 32, 36, 2, 2],
        [Terrain.Wood, 34, 32, 2, 2],
        [Terrain.Wood, 30, 42, 2, 2],
        [Terrain.Wood, 32, 40, 2, 2],
        [Terrain.Wood, 22, 46, 2, 2],
        [Terrain.Wood, 28, 46, 2, 2],
        [Terrain.Wood, 38, 20, 2, 2],
        [Terrain.Wood, 40, 20, 2, 2],
        [Terrain.Wood, 44, 24, 2, 2],
        [Terrain.Wood, 38, 28, 2, 2],
        [Terrain.Wood, 48, 30, 2, 2],
        [Terrain.Wood, 50, 36, 2, 2],
        [Terrain.Wood, 10, 28, 2, 2],
        [Terrain.Wood, 12, 36, 2, 2],
        [Terrain.Wood, 10, 42, 2, 2],
      ],
    },
  ] as { lat: number; lon: number; instead: number[]; parts: Part[] }[],
  /** Grass between the promenade and the parked cars, crossed by a path every `every` tiles. */
  verges: [{ lat: 43.431191, lon: -4.808851, wide: 25, high: 2, every: 6 }],
  /** Stretches of street with a pavement and, behind it, a stone wall; `side` is where the gardens are. Ways in stay open. */
  stoneWalls: [ // Llagu de Mesto
    { lat: 43.430016, lon: -4.808869, wide: 35, side: -1 },
    { lat: 43.429935, lon: -4.808869, wide: 79, side: 1 },
  ],
  /**
   * Streets where a wall goes between the road and the grass, with a pavement in front. In tiles of the map: `x,y` is where
   * the wall starts, it runs `long` tiles east (or south with `down`), and the street is on the `street` side (-1 north or
   * west, 1 south or east).
   */
  kerbs: [
    { x: 123, y: 369, long: 40, street: 1, wall: 'HedgeWall' }, // Llagu de Mesto, east stretch (real)
    { x: 167, y: 500, long: 30, down: true, street: 1 }, // Isla de Cuba: pavement and open lawn (real)
    { x: 118, y: 533, long: 28, street: -1, wall: 'Wall', pavement: false }, // south of Güengüeyu: the garden wall on the road (real)
    // Road to the beach, both stretches: on the west a wall with a hedge right on the road, no pavement (Street View)
    { x: 76, y: 308, long: 26, down: true, street: 1, wall: 'HedgeWall', pavement: false, replaces: true },
    { x: 76, y: 339, long: 24, down: true, street: 1, wall: 'HedgeWall', pavement: false, replaces: true },
    // and on the east, behind the pavement, a stone wall with a hedge
    { x: 82, y: 339, long: 24, down: true, street: -1, wall: 'HedgeWall', pavement: false },
    // Road to Barro: pavement and stone wall on the south-west side (Street View and aerial photo)
    { x: 46, y: 320, long: 11, street: -1, wall: 'Wall' },
    { x: 56, y: 319, long: 16, down: true, street: 1, wall: 'Wall' },
    { x: 58, y: 340, long: 17, street: -1, wall: 'Wall' },
  ] as { x: number; y: number; long: number; down?: boolean; street: 1 | -1; wall?: 'HedgeWall' | 'Wall' | 'StoneWall'; pavement?: false; replaces?: true }[],
  /** Lanes that cross the grid, walled on both sides: every row from `from` to `to`, next to the road found near `x`. */
  laneWalls: [ // Corrazones: old stone wall on the west, wall and tall hedge on the east (Street View)
    { from: 476, to: 496, x: 272, wide: 25, west: 'Wall', east: 'Hedge' },
  ] as { from: number; to: number; x: number; wide: number; west: 'Wall'; east: 'Hedge' }[],
  /** Rocks where seagulls live: they stand on the nearest one and fly around it. */
  gulls: [{ lat: 43.43243, lon: -4.80726 }], // the islet off Palombina
  /** Bikes and surfboards are left on the nearest walkable tile; boats, on the nearest shore. Players know them by their position in this list. */
  vehicles: [
    { kind: 'bike', lat: 43.4312, lon: -4.80872 },
    { kind: 'bike', lat: 43.43117, lon: -4.807 },
    { kind: 'bike', lat: 43.4299, lon: -4.8058 },
    { kind: 'boat', lat: 43.4327, lon: -4.8088 },
    { kind: 'boat', lat: 43.4323, lon: -4.8078 },
    { kind: 'boat', lat: 43.4321, lon: -4.8064 },
    { kind: 'surf', lat: 43.431609, lon: -4.808758 },
    { kind: 'surf', lat: 43.431609, lon: -4.808721 },
    { kind: 'surf', lat: 43.432095, lon: -4.808962 },
    { kind: 'surf', lat: 43.432378, lon: -4.807682 },
    { kind: 'surf', lat: 43.432378, lon: -4.807645 },
    { kind: 'surf', lat: 43.432378, lon: -4.807608 },
    { kind: 'boat', ...spot(110, 60) }, // port
    { kind: 'boat', ...spot(115, 60) }, // port
    { kind: 'boat', ...spot(117, 47) }, // port, tied below the quay
    { kind: 'boat', ...spot(127, 46) }, // port, by the pier
    { kind: 'boat', ...spot(121, 45), motor: true }, // port, the one with an outboard motor
  ] as { kind: VehicleKind; lat: number; lon: number; motor?: boolean }[],
};
