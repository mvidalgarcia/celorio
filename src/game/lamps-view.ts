import type Phaser from 'phaser';
import { drawLamp, LAMP } from '../art/streetlamp.ts';
import { TILE } from '../art/tiles.ts';
import type { WorldMap } from '../core/map.ts';

/** Street lamps: taller than a character, who passes behind them. */
export function addLamps(scene: Phaser.Scene, world: WorldMap) {
  const texture = scene.textures.createCanvas('lamp', LAMP.width, LAMP.height)!;
  drawLamp(texture.context);
  texture.refresh();
  for (const b of world.data.buildings)
    if (b.kind === 'lamp')
      scene.add.image(b.x * TILE + TILE / 2 - LAMP.foot, (b.y + 1) * TILE - 2 - LAMP.height, 'lamp').setOrigin(0).setDepth(1 + b.y);
}
