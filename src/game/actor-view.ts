import type Phaser from 'phaser';
import { CHARACTER, DIRECTIONS, drawCharacter, FRAMES } from '../art/character.ts';
import { TILE } from '../art/tiles.ts';
import type { Actor } from '../core/actor.ts';

const KEY = 'character';

export function createCharacterTexture(scene: Phaser.Scene) {
  const { width, height } = CHARACTER;
  const texture = scene.textures.createCanvas(KEY, width * FRAMES, height * DIRECTIONS.length)!;
  DIRECTIONS.forEach((dir, row) => {
    for (let f = 0; f < FRAMES; f++) {
      drawCharacter(texture.context, f * width, row * height, dir, f);
      texture.add(`${dir}-${f}`, 0, f * width, row * height, width, height);
    }
  });
  texture.refresh();
}

/** Dibuja un Actor. Uno por personaje en pantalla. */
export class ActorView {
  readonly sprite: Phaser.GameObjects.Image;
  private readonly actor: Actor;

  constructor(scene: Phaser.Scene, actor: Actor) {
    this.actor = actor;
    this.sprite = scene.add.image(0, 0, KEY, 'down-0').setOrigin(0);
    this.update();
  }

  update() {
    const { x, y } = this.actor.position;
    this.sprite.setPosition(Math.round(x * TILE), Math.round(y * TILE) + TILE - CHARACTER.height - 1);
    this.sprite.setDepth(1 + y);
    const stepping = this.actor.moving && this.actor.progress < 0.6;
    this.sprite.setFrame(`${this.actor.facing}-${stepping ? 1 + (this.actor.steps % 2) : 0}`);
  }
}
