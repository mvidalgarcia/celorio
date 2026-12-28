/** Zona del mundo real que se convierte en mapa. Para ampliar el juego, amplía `bounds`. */
export const config = {
  bounds: { south: 43.42955, west: -4.8104, north: 43.43333, east: -4.80521 },
  metersPerTile: 1.5,
  /** Paseo de La Rotonda, frente a la playa. Se ajusta al tile caminable más cercano. */
  spawn: { lat: 43.4312, lon: -4.80884 },
};
