import type Phaser from 'phaser';
import { COW, drawCow, drawSheep, HIDES, POSES, type Pose, SHEEP } from '../art/cattle.ts';
import { TILE } from '../art/tiles.ts';
import type { Herds } from '../core/herds.ts';

/** Draws the cows and the sheep. */
export class HerdsView {
  private readonly herds: Herds;
  private readonly images: Phaser.GameObjects.Image[];

  constructor(scene: Phaser.Scene, herds: Herds) {
    this.herds = herds;
    const sheet = (key: string, size: typeof COW, draw: (c: CanvasRenderingContext2D, x: number, pose: Pose) => void) => {
      const texture = scene.textures.createCanvas(key, size.width * POSES.length, size.height)!;
      POSES.forEach((pose, i) => {
        draw(texture.context, i * size.width, pose);
        texture.add(pose, 0, i * size.width, 0, size.width, size.height);
      });
      texture.refresh();
    };
    HIDES.forEach((hide, i) => sheet(`cow-${i}`, COW, (c, x, pose) => drawCow(c, x, 0, pose, hide)));
    sheet('sheep', SHEEP, (c, x, pose) => drawSheep(c, x, 0, pose));
    this.images = herds.beasts.map(({ kind, id }) => scene.add.image(0, 0, kind === 'sheep' ? 'sheep' : `cow-${id % 3 === 1 ? 1 : 0}`).setOrigin(0.5, 1));
  }

  update(view: { x: number; y: number; width: number; height: number }, time: number) {
    this.herds.beasts.forEach((b, i) => {
      const [x, y] = [Math.round(b.x * TILE), Math.round(b.y * TILE) + 7];
      const near = x > view.x - 40 && x < view.x + view.width + 40 && y > view.y - 10 && y < view.y + view.height + 40;
      this.images[i].setVisible(near);
      if (!near) return;
      const pose: Pose = b.doing === 'walk' ? (Math.floor(time / 320 + i) % 2 ? 'walk-1' : 'walk-0') : b.doing;
      this.images[i].setFrame(pose).setFlipX(!b.left).setPosition(x, y).setDepth(0.5 + b.y);
    });
  }
}
