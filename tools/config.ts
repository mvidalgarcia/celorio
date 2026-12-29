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
    { name: 'Kiosko La Rotonda', lat: 43.43101, lon: -4.8089 },
    { name: 'Iglesia y convento', lat: 43.43117, lon: -4.80705 },
    { name: 'Playa de Palombina', lat: 43.43273, lon: -4.80934 },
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
  /** Things missing from OpenStreetMap. The point is their top-left tile, as the debug panel shows it. */
  added: [
    { kind: 'cross', lat: 43.42915, lon: -4.8072, wide: 3, high: 3 }, // where El Bosque and Güengüeyu streets split
    { kind: 'kiosk', lat: 43.431137, lon: -4.809055, wide: 6, high: 4 }, // La Rotonda, where the driveway meets the promenade
    { kind: 'hoguera', lat: 43.431015, lon: -4.807106, wide: 1, high: 1 }, // in the church square
  ] as { kind: BuildingKind; lat: number; lon: number; wide: number; high: number }[],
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
