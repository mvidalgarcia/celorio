import type Phaser from 'phaser';
import { CHARACTER } from '../art/character.ts';
import { TILE } from '../art/tiles.ts';
import { drawUmbrella, UMBRELLA, UMBRELLAS } from '../art/weather.ts';

/** Pixels an open umbrella stands out over the head of whoever holds it. */
export const OVERHEAD = 9;

/** One of the umbrellas, closed until it rains. */
export function addUmbrella(scene: Phaser.Scene, color: number): Phaser.GameObjects.Image {
  if (!scene.textures.exists('umbrellas')) {
    const texture = scene.textures.createCanvas('umbrellas', UMBRELLA.width * UMBRELLAS.length, UMBRELLA.height)!;
    UMBRELLAS.forEach((fill, i) => {
      drawUmbrella(texture.context, i * UMBRELLA.width, fill);
      texture.add(i, 0, i * UMBRELLA.width, 0, UMBRELLA.width, UMBRELLA.height);
    });
    texture.refresh();
  }
  return scene.add.image(0, 0, 'umbrellas', color % UMBRELLAS.length).setOrigin(0).setVisible(false);
}

/** Over someone whose tile has its corner at that pixel, on that row. */
export function holdUmbrella(umbrella: Phaser.GameObjects.Image, x: number, y: number, row: number) {
  umbrella.setPosition(x + (TILE - UMBRELLA.width) / 2, y + TILE - CHARACTER.height - 1 - OVERHEAD).setDepth(1.02 + row);
}
