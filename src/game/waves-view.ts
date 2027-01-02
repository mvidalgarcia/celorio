import type Phaser from 'phaser';
import { corner, TILE } from '../art/tiles.ts';
import { drawWave, WAVE_FRAMES, WAVE_HEIGHT, WAVE_PARTS, WAVE_STAGES, WAVE_VARIANTS } from '../art/wave.ts';
import { Terrain, type WorldMap } from '../core/map.ts';
import type { Swell } from '../core/swell.ts';

/** Just above the ground: whoever is in the water goes in front. */
const DEPTH = 0.5;
/** Pixels from the top of the drawing to the tile where the wave is: a surfer stands on its face. */
const ABOVE = 4;
/** Tiles from the shore at which a wave starts to break. */
const BREAKS = 12;

/** Draws the waves, one image per tile of crest, only over the sea. */
export class WavesView {
  private readonly images: Phaser.GameObjects.Image[] = [];
  private readonly scene: Phaser.Scene;
  private readonly world: WorldMap;
  private readonly swell: Swell;

  constructor(scene: Phaser.Scene, world: WorldMap, swell: Swell) {
    this.scene = scene;
    this.world = world;
    this.swell = swell;
    const wide = WAVE_PARTS * WAVE_VARIANTS * TILE;
    const texture = scene.textures.createCanvas('waves', wide, WAVE_STAGES * WAVE_FRAMES * WAVE_HEIGHT)!;
    for (let stage = 0; stage < WAVE_STAGES; stage++)
      for (let frame = 0; frame < WAVE_FRAMES; frame++)
        for (let part = 0; part < WAVE_PARTS; part++)
          for (let variant = 0; variant < WAVE_VARIANTS; variant++) {
            const x = (part * WAVE_VARIANTS + variant) * TILE;
            const y = (stage * WAVE_FRAMES + frame) * WAVE_HEIGHT;
            drawWave(texture.context, x, y, stage, part, variant, frame);
            texture.add(`${stage}-${part}-${variant}-${frame}`, 0, x, y, TILE, WAVE_HEIGHT);
          }
    texture.refresh();
  }

  update(view: { x: number; y: number; width: number; height: number }, time: number) {
    const left = Math.floor(view.x / TILE);
    const right = Math.floor((view.x + view.width) / TILE);
    const frame = Math.floor(time / 180) % WAVE_FRAMES;
    let used = 0;
    for (const { y, x0, x1 } of this.swell.crests(left, view.y / TILE - 2, right, (view.y + view.height) / TILE + 1)) {
      const py = Math.round(y * TILE) - ABOVE;
      for (let x = Math.max(x0, left); x <= Math.min(x1, right); x++) {
        if (!this.world.hasWaves(x, Math.floor(y)) && this.isSea(x, Math.floor(y))) continue;
        // Only the rows over water: the drawing takes up two tiles, or three
        let from = 0;
        let to = WAVE_HEIGHT;
        for (let row = Math.floor(py / TILE); row * TILE < py + WAVE_HEIGHT; row++) {
          if (this.isSea(x, row) && !corner(this.world, x, row)) continue;
          if (row * TILE <= py + ABOVE) from = Math.max(from, (row + 1) * TILE - py);
          else to = Math.min(to, row * TILE - py);
        }
        if (from >= to) continue;
        const part = x === x0 ? 0 : x === x1 ? 2 : 1;
        const stage = this.nearShore(x, Math.round(y)) ? 1 : 0;
        const image = (this.images[used++] ??= this.scene.add.image(0, 0, 'waves').setOrigin(0).setDepth(DEPTH));
        image.setFrame(`${stage}-${part}-${x % WAVE_VARIANTS}-${frame}`).setPosition(x * TILE, py);
        image.setCrop(0, from, TILE, to - from).setVisible(true);
      }
    }
    for (let i = used; i < this.images.length; i++) this.images[i].setVisible(false);
  }

  private isSea(x: number, y: number) {
    return this.world.inside(x, y) && this.world.terrain(x, y) === Terrain.Sea;
  }

  private nearShore(x: number, y: number) {
    for (let d = 1; d <= BREAKS; d++) if (!this.isSea(x, y + d)) return true;
    return false;
  }
}
