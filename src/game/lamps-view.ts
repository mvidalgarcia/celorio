import type Phaser from 'phaser';
import { standing } from '../art/bulbgarden.ts';
import { drawCables, drawPole, drawStop, POLE, SAG, STOP } from '../art/furniture.ts';
import { drawTwinLamp, TWIN } from '../art/islet.ts';
import { drawLamp, drawTripleLamp, LAMP, TRIPLE } from '../art/streetlamp.ts';
import { TILE } from '../art/tiles.ts';
import type { BuildingKind, Island, WorldMap } from '../core/map.ts';

type Tall = { width: number; height: number; foot: number };
/** Cables hang over everyone, but below the light of the night. */
const OVERHEAD = 1e5;
/** Tiles between two poles that share a cable, at most. */
const SPAN = 42;

/** Where the lamp of a teardrop island stands, in tiles. */
export const tripleLampAt = ({ x, y, toward }: Island) => ({ x: x - toward.x * 1.3, y: y - toward.y * 1.3 + 0.3 });

/** Street lamps, poles and signs: taller than a character, who passes behind them. */
export function addLamps(scene: Phaser.Scene, world: WorldMap) {
  const { buildings } = world.data;
  const paint = (key: string, width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) => {
    if (scene.textures.exists(key)) return;
    const texture = scene.textures.createCanvas(key, width, height)!;
    draw(texture.context);
    texture.refresh();
  };
  const stand = (kind: BuildingKind, size: Tall, draw: (c: CanvasRenderingContext2D) => void) => {
    paint(kind, size.width, size.height, draw);
    for (const b of buildings)
      if (b.kind === kind) scene.add.image(b.x * TILE + TILE / 2 - size.foot, (b.y + 1) * TILE - 2 - size.height, kind).setOrigin(0).setDepth(1 + b.y);
  };
  stand('lamp', LAMP, drawLamp);
  stand('pole', POLE, drawPole);
  stand('stop', STOP, drawStop);
  // The tall lamp with two arms of the islet, near its southern end
  paint('twinlamp', TWIN.width, TWIN.height, drawTwinLamp);
  for (const b of buildings)
    if (b.kind === 'islet') scene.add.image((b.x + 1.5) * TILE - TWIN.foot, (b.y + 2.5) * TILE - TWIN.height, 'twinlamp').setOrigin(0).setDepth(1 + b.y + 2);

  // The one with three arms behind the tree of the teardrop, on the side away from the entrance
  paint('triplelamp', TRIPLE.width, TRIPLE.height, drawTripleLamp);
  for (const island of world.data.islands) {
    const { x, y } = tripleLampAt(island);
    scene.add.image(x * TILE - TRIPLE.foot, y * TILE - TRIPLE.height, 'triplelamp').setOrigin(0).setDepth(y);
  }

  // The houses, hedges and trees around the teardrop that stand taller than a character
  standing(world.data).forEach((s, i) => {
    paint(`bulb-${i}`, s.width, s.height, s.draw);
    scene.add.image(s.x, s.y, `bulb-${i}`).setOrigin(0).setDepth(s.depth);
  });

  // Each pole shares its cables with the next one to the east and to the south, if they are in line
  const poles = buildings.filter((b) => b.kind === 'pole');
  const top = (y: number) => (y + 1) * TILE - 2 - POLE.height + POLE.cable;
  for (const a of poles) {
    const next = (gap: (b: (typeof poles)[number]) => number) =>
      poles.filter((b) => gap(b) > 0 && gap(b) < SPAN).sort((p, q) => gap(p) - gap(q))[0];
    const east = next((b) => (b.y === a.y ? b.x - a.x : 0));
    if (east) {
      const long = (east.x - a.x) * TILE;
      paint(`cables-${long}`, long, SAG + 6, (c) => drawCables(c, long));
      scene.add.image(a.x * TILE + TILE / 2, top(a.y), `cables-${long}`).setOrigin(0).setDepth(OVERHEAD).setAlpha(0.75);
    }
    const south = next((b) => (b.x === a.x ? b.y - a.y : 0));
    if (south)
      for (const side of [-6, 6])
        scene.add.rectangle(a.x * TILE + TILE / 2 + side, top(a.y), 1, (south.y - a.y) * TILE, 0x34343c, 0.6).setOrigin(0).setDepth(OVERHEAD);
  }
}
