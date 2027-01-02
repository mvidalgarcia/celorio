import type Phaser from 'phaser';
import { BATHER, BATHERS, drawBather, drawSpot, SPOT, SPOTS } from '../art/beach.ts';
import { TILE } from '../art/tiles.ts';
import type { WorldMap } from '../core/map.ts';

/** People sunbathing, and others in the water, rocked by the sea. */
export class BeachView {
  private readonly towels: Phaser.GameObjects.Image[];
  private readonly bathers: { image: Phaser.GameObjects.Image; x: number; y: number }[];

  private readonly world: WorldMap;

  constructor(scene: Phaser.Scene, world: WorldMap) {
    this.world = world;
    const spots = scene.textures.createCanvas('beach-spots', SPOT.width * SPOTS, SPOT.height)!;
    for (let i = 0; i < SPOTS; i++) {
      drawSpot(spots.context, i * SPOT.width, 0, i);
      spots.add(i, 0, i * SPOT.width, 0, SPOT.width, SPOT.height);
    }
    spots.refresh();
    const heads = scene.textures.createCanvas('beach-bathers', BATHER.width * BATHERS, BATHER.height)!;
    for (let i = 0; i < BATHERS; i++) {
      drawBather(heads.context, i * BATHER.width, 0, i);
      heads.add(i, 0, i * BATHER.width, 0, BATHER.width, BATHER.height);
    }
    heads.refresh();
    // On a towel: under the feet of whoever walks past it
    this.towels = world.data.sunbathers.map(({ x, y }, i) =>
      scene.add.image(x * TILE, (y + 3) * TILE - SPOT.height, 'beach-spots', i % SPOTS).setOrigin(0).setDepth(1 + y + 0.9),
    );
    this.bathers = world.data.bathers.map(({ x, y }, i) => ({ image: scene.add.image(x * TILE, 0, 'beach-bathers', i % BATHERS).setOrigin(0).setDepth(1 + y), x, y }));
  }

  /** The bathers follow the edge of the water. */
  tideChanged() {
    this.world.data.bathers.forEach(({ x, y }, i) => {
      Object.assign(this.bathers[i], this.world.drift(x, y, true, 2));
      this.bathers[i].image.setDepth(1 + this.bathers[i].y);
    });
  }

  /** `empty`: everybody goes home when it rains, and at night. */
  update(time: number, empty: boolean) {
    for (const towel of this.towels) towel.setVisible(!empty);
    this.bathers.forEach(({ image, x, y }, i) => {
      image.setVisible(!empty);
      const t = time / 1000 + i * 2.3;
      image.setPosition(Math.round(x * TILE + Math.sin(t * 0.23) * 10), Math.round(y * TILE + Math.sin(t * 1.9) * 1.4));
    });
  }
}
