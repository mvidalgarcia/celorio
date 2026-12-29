import type Phaser from 'phaser';
import {
  drawGull, drawGullShadow, flightAt, GULL, GULL_FEET, GULL_POSES, GULL_SHADOW, perchedAt,
} from '../art/gulls.ts';
import { TILE } from '../art/tiles.ts';
import type { WorldMap } from '../core/map.ts';

const FLYING = 7;
const PERCHED = 7;
/** Flying gulls pass above any character. */
const DEPTH = 1e5;
/** Pixels a gull can get away from the middle of its rock. */
const REACH = 190;

type Cell = { x: number; y: number };
type Flock = {
  x: number;
  y: number;
  perched: Phaser.GameObjects.Image[];
  flying: { gull: Phaser.GameObjects.Image; shadow: Phaser.GameObjects.Image }[];
};

/** Tiles of the rock, well apart from each other. */
function spread(rock: Cell[], count: number): Cell[] {
  const chosen = rock.slice(0, 1);
  const gap = (c: Cell) => Math.min(...chosen.map((o) => Math.hypot(o.x - c.x, o.y - c.y)));
  while (chosen.length < Math.min(count, rock.length)) chosen.push(rock.reduce((a, b) => (gap(b) > gap(a) ? b : a)));
  return chosen;
}

/** Animates the gulls that live on the rocks. Each player sees their own: they are only decoration. */
export class GullsView {
  private readonly flocks: Flock[];

  constructor(scene: Phaser.Scene, world: WorldMap) {
    const texture = scene.textures.createCanvas('gull', GULL.width * GULL_POSES.length, GULL.height)!;
    GULL_POSES.forEach((pose, i) => {
      drawGull(texture.context, pose, i * GULL.width, 0);
      texture.add(pose, 0, i * GULL.width, 0, GULL.width, GULL.height);
    });
    texture.refresh();
    const shade = scene.textures.createCanvas('gull-shadow', GULL_SHADOW.width, GULL_SHADOW.height)!;
    drawGullShadow(shade.context);
    shade.refresh();

    this.flocks = world.data.gulls.map((spot) => {
      const rock = world.patch(spot.x, spot.y);
      const middle = (axis: 'x' | 'y') => (rock.reduce((sum, c) => sum + c[axis], 0) / rock.length + 0.5) * TILE;
      const perches = spread(rock, PERCHED);
      return {
        x: Math.round(middle('x')),
        y: Math.round(middle('y')),
        perched: perches.map(({ x, y }) =>
          scene.add
            .image(x * TILE + (TILE - GULL.width) / 2, y * TILE + 11 - GULL_FEET, 'gull', 'stand')
            .setOrigin(0)
            .setDepth(1 + y),
        ),
        flying: Array.from({ length: FLYING }, () => ({
          gull: scene.add.image(0, 0, 'gull', 'sideFlat').setOrigin(0).setDepth(DEPTH),
          shadow: scene.add.image(0, 0, 'gull-shadow').setOrigin(0).setDepth(0.5).setAlpha(0.22),
        })),
      };
    });
  }

  update(view: { x: number; y: number; width: number; height: number }, time: number) {
    for (const { x, y, perched, flying } of this.flocks) {
      const near =
        x > view.x - REACH && x < view.x + view.width + REACH && y > view.y - REACH && y < view.y + view.height + REACH;
      perched.forEach((image, i) => {
        image.setVisible(near);
        if (!near) return;
        const { pose, flip } = perchedAt(i, time);
        image.setFrame(pose).setFlipX(flip);
      });
      flying.forEach(({ gull, shadow }, i) => {
        gull.setVisible(near);
        shadow.setVisible(near);
        if (!near) return;
        const flight = flightAt(i, time);
        const [gx, gy] = [x + flight.x, y + flight.y];
        gull
          .setFrame(flight.pose)
          .setFlipX(flight.flip)
          .setPosition(gx - GULL.width / 2, gy - flight.height - GULL.height / 2);
        shadow.setPosition(gx - GULL_SHADOW.width / 2, gy - GULL_SHADOW.height / 2);
      });
    }
  }
}
