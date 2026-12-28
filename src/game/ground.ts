import type Phaser from 'phaser';
import { drawCell, isAnimated, TILE } from '../art/tiles.ts';
import type { WorldMap } from '../core/map.ts';

const CELLS = 16;
const SIZE = CELLS * TILE;

type Chunk = { images: Phaser.GameObjects.Image[]; keys: string[] };

/** Dibuja el suelo por trozos, solo los cercanos a la cámara: el mapa puede crecer sin gastar más memoria. */
export class Ground {
  private readonly chunks = new Map<string, Chunk>();
  private frame = 0;
  private readonly scene: Phaser.Scene;
  private readonly world: WorldMap;

  constructor(scene: Phaser.Scene, world: WorldMap) {
    this.scene = scene;
    this.world = world;
  }

  update(view: { x: number; y: number; width: number; height: number }, time: number) {
    const frame = Math.floor(time / 700) % 2;
    if (frame !== this.frame) {
      this.frame = frame;
      for (const c of this.chunks.values()) this.showFrame(c);
    }
    const { width, height } = this.world.data;
    const x0 = Math.max(0, Math.floor(view.x / SIZE));
    const y0 = Math.max(0, Math.floor(view.y / SIZE));
    const x1 = Math.min(Math.ceil(width / CELLS) - 1, Math.floor((view.x + view.width) / SIZE));
    const y1 = Math.min(Math.ceil(height / CELLS) - 1, Math.floor((view.y + view.height) / SIZE));

    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) if (!this.chunks.has(`${x},${y}`)) this.create(x, y);

    for (const [key, chunk] of this.chunks) {
      const [x, y] = key.split(',').map(Number);
      if (x >= x0 - 1 && x <= x1 + 1 && y >= y0 - 1 && y <= y1 + 1) continue;
      chunk.images.forEach((i) => i.destroy());
      chunk.keys.forEach((k) => this.scene.textures.remove(k));
      this.chunks.delete(key);
    }
  }

  private create(cx: number, cy: number) {
    const cells: [number, number][] = [];
    for (let y = 0; y < CELLS; y++)
      for (let x = 0; x < CELLS; x++) if (this.world.inside(cx * CELLS + x, cy * CELLS + y)) cells.push([x, y]);
    const animated = cells.some(([x, y]) => isAnimated(this.world.terrain(cx * CELLS + x, cy * CELLS + y)));

    const chunk: Chunk = { images: [], keys: [] };
    for (let frame = 0; frame < (animated ? 2 : 1); frame++) {
      const key = `ground-${cx}-${cy}-${frame}`;
      const texture = this.scene.textures.createCanvas(key, SIZE, SIZE)!;
      for (const [x, y] of cells)
        drawCell(texture.context, this.world, cx * CELLS + x, cy * CELLS + y, x * TILE, y * TILE, frame);
      texture.refresh();
      chunk.keys.push(key);
      chunk.images.push(this.scene.add.image(cx * SIZE, cy * SIZE, key).setOrigin(0).setDepth(0));
    }
    this.showFrame(chunk);
    this.chunks.set(`${cx},${cy}`, chunk);
  }

  private showFrame(chunk: Chunk) {
    chunk.images.forEach((image, i) => image.setVisible(chunk.images.length === 1 || i === this.frame));
  }
}
