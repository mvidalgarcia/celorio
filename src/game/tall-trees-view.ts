import type Phaser from 'phaser';
import { drawTallTree, drawTreeShade, TALL_TREE, TREE_SHADE } from '../art/talltree.ts';
import { drawStonePine, drawStonePineShade, STONE_PINE } from '../art/gardener.ts';
import { TILE } from '../art/tiles.ts';
import type { WorldMap } from '../core/map.ts';

/** Pixels each trunk leans, in turn: two neighbours never look the same. */
const LEANS = [-12, 9, -5, 13];
/** Opacity of a crown with the player behind it. */
const SEEN_THROUGH = 0.45;
const FADE = 250;

/** Trees far taller than a character, who walks in their shade and passes behind them. */
export class TallTreesView {
  private readonly trees: Phaser.GameObjects.Image[];

  constructor(scene: Phaser.Scene, world: WorldMap) {
    const { width, height, foot } = TALL_TREE;
    const spots = world.data.buildings
      .filter((b) => b.kind === 'talltree' || b.kind === 'planter')
      // In a planter, it grows in the middle
      .map((b) => ({ ...b, in: b.kind === 'planter' ? 1 : 0 }))
      .map((b) => ({ x: (b.x + b.in) * TILE + TILE / 2, y: (b.y + b.in + 1) * TILE, row: b.y + b.in }));
    const texture = scene.textures.createCanvas('talltree', width * LEANS.length, height)!;
    LEANS.forEach((lean, i) => {
      drawTallTree(texture.context, i * width, 0, lean);
      texture.add(`${i}`, 0, i * width, 0, width, height);
    });
    texture.refresh();
    this.trees = spots.map(({ x, y, row }, i) =>
      scene.add.image(x - foot, y - height, 'talltree', `${i % LEANS.length}`).setOrigin(0).setDepth(1 + row),
    );
    this.addPines(scene, world);
    if (!spots.length) return;

    // A single drawing for all the shadows: where two overlap, it is no darker.
    const left = Math.min(...spots.map((s) => s.x)) - TREE_SHADE.foot.x;
    const top = Math.min(...spots.map((s) => s.y)) - TREE_SHADE.foot.y;
    const right = Math.max(...spots.map((s) => s.x)) - TREE_SHADE.foot.x + TREE_SHADE.width;
    const bottom = Math.max(...spots.map((s) => s.y)) - TREE_SHADE.foot.y + TREE_SHADE.height;
    const shade = scene.textures.createCanvas('talltree-shade', right - left, bottom - top)!;
    shade.context.fillStyle = '#282848';
    for (const { x, y } of spots) drawTreeShade(shade.context, x - TREE_SHADE.foot.x - left, y - TREE_SHADE.foot.y - top);
    shade.refresh();
    scene.add.image(left, top, 'talltree-shade').setOrigin(0).setDepth(0.5).setAlpha(0.3);
  }

  /** The stone pine, which has its own drawing and throws a shadow around its foot. */
  private addPines(scene: Phaser.Scene, world: WorldMap) {
    const { width, height, foot } = STONE_PINE;
    const pines = world.data.buildings.filter((b) => b.kind === 'stonepine');
    if (!pines.length) return;
    const crown = scene.textures.createCanvas('stonepine', width, height)!;
    drawStonePine(crown.context);
    crown.refresh();
    const shade = scene.textures.createCanvas('stonepine-shade', width, 90)!;
    shade.context.fillStyle = '#282848';
    drawStonePineShade(shade.context);
    shade.refresh();
    for (const b of pines) {
      const [x, y] = [b.x * TILE + TILE / 2 - foot, (b.y + 1) * TILE];
      scene.add.image(x, y - 78, 'stonepine-shade').setOrigin(0).setDepth(0.5).setAlpha(0.3);
      this.trees.push(scene.add.image(x, y - height, 'stonepine').setOrigin(0).setDepth(1 + b.y));
    }
  }

  /** Crowns turn see-through while the player is behind them. */
  update(player: { x: number; y: number }, delta: number) {
    for (const tree of this.trees) {
      const [dx, dy] = [player.x - tree.x - tree.width / 2, player.y - tree.y - 60];
      const behind = (dx / (tree.width / 2 - 6)) ** 2 + (dy / 66) ** 2 < 1;
      const step = delta / FADE;
      tree.setAlpha(behind ? Math.max(SEEN_THROUGH, tree.alpha - step) : Math.min(1, tree.alpha + step));
    }
  }
}
