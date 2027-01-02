import type Phaser from 'phaser';
import { drawOpenDoor, drawPortalRoof, PORTAL } from '../art/portal.ts';
import { TILE } from '../art/tiles.ts';
import type { WorldMap } from '../core/map.ts';

/** Tiles from a gate at which it opens. */
const NEAR = 1.6;

/** The gates: their roof, which one goes under, and their door, which opens when somebody stands before it. */
export class GateView {
  private readonly gates: { y: number; west: number; east: number; door: Phaser.GameObjects.Image }[];

  constructor(scene: Phaser.Scene, world: WorldMap) {
    const { width, height, leaf } = PORTAL;
    const roof = scene.textures.createCanvas('portal-roof', width, height)!;
    drawPortalRoof(roof.context);
    roof.refresh();
    const open = scene.textures.createCanvas('portal-door', leaf.width + 3, leaf.height)!;
    drawOpenDoor(open.context);
    open.refresh();
    this.gates = world.gates.map((g) => {
      const [x, y] = [(g.west + 1) * TILE, (g.y - 1) * TILE];
      scene.add.image(x, y, 'portal-roof').setOrigin(0).setDepth(g.y + 2);
      return { ...g, door: scene.add.image(x + leaf.x, y + leaf.y, 'portal-door').setOrigin(0).setDepth(g.y - 2).setVisible(false) };
    });
  }

  update(people: { x: number; y: number }[]) {
    for (const g of this.gates) g.door.setVisible(people.some((p) => Math.abs(p.y - g.y) < NEAR && p.x > g.west - NEAR && p.x < g.east + NEAR));
  }
}
