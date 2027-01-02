import type Phaser from 'phaser';
import { drawLamp, LAMP } from '../art/churchinside.ts';
import { TILE } from '../art/tiles.ts';
import type { Actor } from '../core/actor.ts';
import type { Interior } from '../core/interiors.ts';
import type { WorldMap } from '../core/map.ts';
import { toast } from './toast.ts';

/** What is above people's heads inside a building, and its name on going in. */
export class InteriorView {
  private readonly world: WorldMap;
  private current: Interior | undefined;

  constructor(scene: Phaser.Scene, world: WorldMap) {
    this.world = world;
    const texture = scene.textures.createCanvas('church-lamp', LAMP.width, LAMP.height)!;
    drawLamp(texture.context);
    texture.refresh();
    for (const room of world.data.interiors)
      if (room.kind === 'church')
        scene.add.image((room.x + room.wide / 2) * TILE, (room.y + 9) * TILE, 'church-lamp').setOrigin(0.5, 0).setDepth(1e5).setAlpha(0.92);
  }

  update(player: Actor) {
    const room = this.world.interiorAt(player.x, player.y);
    if (room === this.current) return;
    this.current = room;
    if (room) toast(room.name, 3500);
  }
}
