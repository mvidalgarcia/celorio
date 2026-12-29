import type { BuildingKind } from '../src/core/map.ts';

/** Real-world area that becomes the map. To grow the game, grow `bounds`. */
export const config = {
  bounds: { south: 43.42855, west: -4.8104, north: 43.43333, east: -4.80446 },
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
    { name: 'Supermercado Peñamesada', lat: 43.42921, lon: -4.80978 },
  ],
  /**
   * Buildings placed by hand, by OpenStreetMap id: straightening stretches the blocks and can leave them away from
   * their street. `kind` is for those OpenStreetMap does not say what they are. The point is the street tile their bottom-right corner faces, as the debug panel shows it.
   */
  pinned: [
    { id: 563457322, lat: 43.42958, lon: -4.80727, wide: 7, high: 6, pavement: true }, // sewage pumping station
    { id: 563457292, lat: 43.42962, lon: -4.80533, wide: 9, high: 6, pavement: false }, // on the slant beside the teardrop
    // Peñamesada supermarket. It really faces the street to the east, but façades are only seen from the south.
    { id: 563485035, lat: 43.429206, lon: -4.809722, wide: 11, high: 12, pavement: true, kind: 'market' },
    { id: 563482554, lat: 43.432702, lon: -4.810150, wide: 13, high: 9, pavement: false, kind: 'tabanu' }, // El Tábanu, over Palombina beach
  ] as { id: number; lat: number; lon: number; wide: number; high: number; pavement: boolean; kind?: BuildingKind }[],
  /**
   * Streets that must come out horizontal, by the OpenStreetMap ids of their two ends: they slant so little that they
   * look parallel to their neighbours, but too much for the straightening to notice.
   */
  level: [[1607456858, 521632259]] as [number, number][], // El Bosque, from the stone cross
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
    { kind: 'cross', lat: 43.42915, lon: -4.8072, wide: 3, high: 3 }, // where El Bosque and Güengüeyu streets split
    { kind: 'kiosk', lat: 43.431245, lon: -4.809055, wide: 6, high: 4, pavement: 2 }, // La Rotonda, across from the stairs to the beach
    { kind: 'hoguera', lat: 43.431015, lon: -4.807106, wide: 1, high: 1 }, // in the church square
    // Palombina beach bar. It really backs onto the hillside, but façades are only seen from the south.
    { kind: 'beachbar', lat: 43.432176, lon: -4.809315, wide: 6, high: 3, pavement: 5 },
    { kind: 'table', lat: 43.432081, lon: -4.809315, wide: 1, high: 1 },
    { kind: 'table', lat: 43.432095, lon: -4.809277, wide: 1, high: 1 },
    { kind: 'table', lat: 43.432081, lon: -4.809240, wide: 1, high: 1 },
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
  ] as { kind: BuildingKind; lat: number; lon: number; wide: number; high: number; pavement?: number }[],
  /** Paved terraces around a building, from their top-left tile. */
  terraces: [
    { lat: 43.432891, lon: -4.810150, wide: 4, high: 20 }, // El Tábanu: beside the beach, from the street
    { lat: 43.432702, lon: -4.810391, wide: 13, high: 6 }, // and in front of the house
  ],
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
  ],
  /** Stairs down to the beach, heading north, or east if `across`. Those with a `landing` start from a street on their left. */
  stairs: [
    { lat: 43.431326, lon: -4.808869, wide: 3, high: 6, landing: 0 }, // corner of La Rotonda
    { lat: 43.431609, lon: -4.808869, wide: 2, high: 5, landing: 2 }, // halfway along the walk
    { lat: 43.432729, lon: -4.810075, wide: 3, high: 2, landing: 0, across: true }, // from Palombina up to El Tábanu
  ] as { lat: number; lon: number; wide: number; high: number; landing: number; across?: boolean }[],
  /** Grass between the promenade and the parked cars, crossed by a path every `every` tiles. */
  verges: [{ lat: 43.431191, lon: -4.808851, wide: 25, high: 2, every: 6 }],
  /** Rocks where seagulls live: they stand on the nearest one and fly around it. */
  gulls: [{ lat: 43.43243, lon: -4.80726 }], // the islet off Palombina
  /** Bikes are left on the nearest walkable tile; boats, on the nearest shore. */
  vehicles: [
    { kind: 'bike', lat: 43.4312, lon: -4.80872 },
    { kind: 'bike', lat: 43.43117, lon: -4.807 },
    { kind: 'bike', lat: 43.4299, lon: -4.8058 },
    { kind: 'boat', lat: 43.4327, lon: -4.8088 },
    { kind: 'boat', lat: 43.4323, lon: -4.8078 },
    { kind: 'boat', lat: 43.4321, lon: -4.8064 },
  ] as { kind: 'bike' | 'boat'; lat: number; lon: number }[],
};
