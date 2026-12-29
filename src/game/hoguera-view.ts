import type Phaser from 'phaser';
import { drawHoguera, HOGUERA, HOGUERA_FRAMES } from '../art/hoguera.ts';
import { TILE } from '../art/tiles.ts';
import type { WorldMap } from '../core/map.ts';

/** The trunk stands far above its tile: it is a sprite, so that characters can pass behind it. */
export class HogueraView {
  private readonly trunks: Phaser.GameObjects.Image[];

  constructor(scene: Phaser.Scene, world: WorldMap) {
    const { width, height, foot } = HOGUERA;
    const texture = scene.textures.createCanvas('hoguera', width * HOGUERA_FRAMES, height)!;
    for (let f = 0; f < HOGUERA_FRAMES; f++) {
      drawHoguera(texture.context, f * width, 0, f);
      texture.add(`${f}`, 0, f * width, 0, width, height);
    }
    texture.refresh();
    this.trunks = world.data.buildings
      .filter((b) => b.kind === 'hoguera')
      .map((b) =>
        scene.add
          .image(b.x * TILE + TILE / 2 - foot, (b.y + 1) * TILE - height, 'hoguera', '0')
          .setOrigin(0)
          .setDepth(1 + b.y),
      );
  }

  update(time: number) {
    const frame = `${Math.floor(time / 120) % HOGUERA_FRAMES}`;
    for (const trunk of this.trunks) trunk.setFrame(frame);
  }
}
