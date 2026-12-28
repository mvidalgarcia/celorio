/** Real-world area that becomes the map. To grow the game, grow `bounds`. */
export const config = {
  bounds: { south: 43.42925, west: -4.8104, north: 43.43333, east: -4.80446 },
  metersPerTile: 1.5,
  /** La Rotonda promenade, facing the beach. Snaps to the nearest walkable tile. */
  spawn: { lat: 43.4312, lon: -4.80884 },
  /** Places the debug panel can jump to. */
  places: [
    { name: 'Paseo de La Rotonda', lat: 43.43123, lon: -4.80851 },
    { name: 'Iglesia y convento', lat: 43.43117, lon: -4.80705 },
    { name: 'Playa de Palombina', lat: 43.43273, lon: -4.80934 },
    { name: 'Playa de las Cámaras', lat: 43.43198, lon: -4.80861 },
    { name: 'Playa de los Curas', lat: 43.43185, lon: -4.80667 },
    { name: 'El Bosque', lat: 43.4299, lon: -4.8058 },
  ],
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
