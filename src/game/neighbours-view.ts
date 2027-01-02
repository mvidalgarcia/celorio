import type Phaser from 'phaser';
import { CHARACTER, CROWD, DIRECTIONS, drawCharacter, FRAMES } from '../art/character.ts';
import { COATS, DOG, drawDog } from '../art/dog.ts';
import { TILE } from '../art/tiles.ts';
import type { Direction } from '../core/actor.ts';
import type { Neighbours } from '../core/neighbours.ts';
import type { WorldMap } from '../core/map.ts';
import { say, stayOnScreen } from './bubble.ts';
import { addUmbrella, holdUmbrella, OVERHEAD } from './umbrella.ts';

type Draw = (c: CanvasRenderingContext2D, x: number, y: number, dir: Direction, frame: number) => void;

export function sheet(scene: Phaser.Scene, key: string, { width, height }: { width: number; height: number }, draw: Draw) {
  const texture = scene.textures.createCanvas(key, width * FRAMES, height * DIRECTIONS.length)!;
  DIRECTIONS.forEach((dir, row) => {
    for (let f = 0; f < FRAMES; f++) {
      draw(texture.context, f * width, row * height, dir, f);
      texture.add(`${dir}-${f}`, 0, f * width, row * height, width, height);
    }
  });
  texture.refresh();
}

/** Draws the neighbours out for a walk, their dogs and what they say. */
export class NeighboursView {
  private readonly shown: { person: Phaser.GameObjects.Image; umbrella?: Phaser.GameObjects.Image; dog?: Phaser.GameObjects.Image; label: HTMLElement }[];
  private readonly neighbours: Neighbours;
  private readonly world: WorldMap;

  constructor(scene: Phaser.Scene, neighbours: Neighbours, world: WorldMap) {
    this.world = world;
    this.neighbours = neighbours;
    CROWD.forEach((look, i) => sheet(scene, `neighbour-${i}`, CHARACTER, (c, x, y, dir, f) => drawCharacter(c, x, y, dir, f, look)));
    COATS.forEach((coat, i) => sheet(scene, `dog-${i}`, DOG, (c, x, y, dir, f) => drawDog(c, x, y, dir, f, coat)));
    const layer = document.getElementById('names')!;
    this.shown = neighbours.people.map(({ id, dog }) => {
      const label = document.createElement('div');
      layer.append(label);
      return {
        person: scene.add.image(0, 0, `neighbour-${id % CROWD.length}`).setOrigin(0),
        dog: dog ? scene.add.image(0, 0, `dog-${id % COATS.length}`).setOrigin(0) : undefined,
        // Some of them do not mind getting wet
        umbrella: id % 6 === 4 ? undefined : addUmbrella(scene, id * 5),
        label,
      };
    });
  }

  say(id: number, text: string) {
    say(this.shown[id].label, text);
  }

  update(view: { x: number; y: number; width: number; height: number }, zoom: number, raining: boolean) {
    this.neighbours.people.forEach((p, i) => {
      const { person, umbrella, dog, label } = this.shown[i];
      const [x, y] = [Math.round(p.x * TILE), Math.round(p.y * TILE)];
      const margin = 3 * TILE;
      // Whoever was crossing the beach when the tide came in is not seen walking on the water
      const near = !this.world.allows(Math.round(p.x), Math.round(p.y), 'boat') && x > view.x - margin && x < view.x + view.width + margin && y > view.y - margin && y < view.y + view.height + margin;
      person.setVisible(near);
      dog?.setVisible(near);
      umbrella?.setVisible(near && raining);
      label.hidden = !near;
      if (!near) return;
      const step = Math.floor(p.walked * 1.6);
      const frame = (still: boolean) => (still || step % 2 === 0 ? 0 : 1 + ((step >> 1) % 2));
      person.setFrame(`${p.facing}-${frame(!p.moving)}`).setPosition(x, y + TILE - CHARACTER.height - 1).setDepth(1 + p.y);
      if (umbrella?.visible) holdUmbrella(umbrella, x, y, p.y);
      if (p.dog)
        dog!
          .setFrame(`${p.dog.facing}-${frame(!p.moving)}`)
          .setPosition(Math.round(p.dog.x * TILE), Math.round(p.dog.y * TILE) + TILE - DOG.height)
          .setDepth(0.99 + p.dog.y);
      stayOnScreen(label, Math.round((x + TILE / 2 - view.x) * zoom), Math.round((y - 7 - (umbrella?.visible ? OVERHEAD : 0) - view.y) * zoom));
    });
  }
}
