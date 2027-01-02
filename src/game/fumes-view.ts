import type Phaser from 'phaser';
import { drawPuff, PUFF_SIZES, puffAt, PUFFS } from '../art/fumes.ts';
import { grilleOf } from '../art/pumpingside.ts';
import { TILE } from '../art/tiles.ts';
import type { WorldMap } from '../core/map.ts';

/** Above any character: whoever walks by gets lost in the cloud. */
const DEPTH = 1e5;
/** Pixels the cloud can reach from the grille. */
const REACH = 100;

/** Animates the fumes of the pumping stations; they do no harm. */
export class FumesView {
  private readonly clouds: { x: number; y: number; puffs: Phaser.GameObjects.Image[] }[];

  constructor(scene: Phaser.Scene, world: WorldMap) {
    PUFF_SIZES.forEach((radius, size) => {
      const texture = scene.textures.createCanvas(`puff-${size}`, radius * 2, radius * 2)!;
      drawPuff(texture.context, radius, radius, radius);
      texture.refresh();
    });
    this.clouds = world.data.buildings
      .filter((b) => b.kind === 'pumpingside')
      .map((b) => ({
        x: b.x * TILE + grilleOf(TILE).x,
        y: b.y * TILE + grilleOf(TILE).y,
        puffs: Array.from({ length: PUFFS }, () => scene.add.image(0, 0, 'puff-0').setOrigin(0).setDepth(DEPTH)),
      }));
  }

  update(view: { x: number; y: number; width: number; height: number }, time: number) {
    for (const { x, y, puffs } of this.clouds) {
      const near =
        x > view.x - REACH && x < view.x + view.width + REACH && y > view.y - REACH && y < view.y + view.height + REACH;
      puffs.forEach((image, i) => {
        image.setVisible(near);
        if (!near) return;
        const puff = puffAt(i, time);
        const radius = PUFF_SIZES[puff.size];
        image.setTexture(`puff-${puff.size}`).setPosition(x + puff.x - radius, y + puff.y - radius).setAlpha(puff.alpha);
      });
    }
  }
}
