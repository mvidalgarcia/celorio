import type Phaser from 'phaser';
import { CHARACTER, DIRECTIONS, drawCharacter, FRAMES } from '../art/character.ts';
import { TILE } from '../art/tiles.ts';
import { drawVehicle, VEHICLE_SIZE } from '../art/vehicles.ts';
import type { Actor } from '../core/actor.ts';
import type { Travel, Vehicle } from '../core/fleet.ts';
import type { VehicleKind } from '../core/map.ts';

const SIZE: Record<Travel, { width: number; height: number }> = { foot: CHARACTER, ...VEHICLE_SIZE };
/** Píxeles que sobresale el dibujo por debajo de su tile. */
const BELOW: Record<Travel, number> = { foot: -1, bike: 0, boat: 9 };
const VEHICLES: VehicleKind[] = ['bike', 'boat'];

export function createActorTextures(scene: Phaser.Scene) {
  for (const travel of ['foot', ...VEHICLES] as Travel[]) {
    const { width, height } = SIZE[travel];
    const texture = scene.textures.createCanvas(travel, width * FRAMES, height * DIRECTIONS.length)!;
    DIRECTIONS.forEach((dir, row) => {
      for (let f = 0; f < FRAMES; f++) {
        if (travel === 'foot') drawCharacter(texture.context, f * width, row * height, dir, f);
        else drawVehicle(texture.context, travel, f * width, row * height, dir, f, true);
        texture.add(`${dir}-${f}`, 0, f * width, row * height, width, height);
      }
    });
    texture.refresh();
  }
  for (const kind of VEHICLES) {
    const { width, height } = VEHICLE_SIZE[kind];
    const texture = scene.textures.createCanvas(`${kind}-parked`, width, height)!;
    drawVehicle(texture.context, kind, 0, 0, 'left', kind === 'bike' ? -1 : 0, false);
    texture.refresh();
  }
}

function put(sprite: Phaser.GameObjects.Image, travel: Travel, x: number, y: number) {
  const { width, height } = SIZE[travel];
  sprite.setPosition(Math.round(x * TILE + (TILE - width) / 2), Math.round(y * TILE) + TILE - height + BELOW[travel]);
  sprite.setDepth(1 + y);
}

/** Dibuja un Actor. Uno por personaje en pantalla. */
export class ActorView {
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly actor: Actor;

  constructor(scene: Phaser.Scene, actor: Actor) {
    this.actor = actor;
    this.sprite = scene.add.image(0, 0, 'foot', 'down-0').setOrigin(0);
    this.update();
  }

  /** Centro del personaje en píxeles del mundo. */
  get center() {
    const { x, y } = this.actor.position;
    return { x: Math.round(x * TILE) + TILE / 2, y: Math.round(y * TILE) + TILE / 2 };
  }

  update() {
    const { travel, facing, moving, progress, steps, position } = this.actor;
    put(this.sprite, travel, position.x, position.y + 0.01); // por delante de lo que haya aparcado en su tile
    // La bici y la barca cambian de postura cada varios tiles: van más rápido que los pies.
    const frame = travel === 'foot' ? (moving && progress < 0.6 ? 1 + (steps % 2) : 0) : moving ? 1 + ((steps >> 1) % 2) : 0;
    this.sprite.setTexture(travel, `${facing}-${frame}`);
  }
}

/** Dibuja las bicis y barcas aparcadas. */
export class FleetView {
  private readonly sprites: Phaser.GameObjects.Image[] = [];
  private readonly scene: Phaser.Scene;
  private readonly parked: Vehicle[];

  constructor(scene: Phaser.Scene, parked: Vehicle[]) {
    this.scene = scene;
    this.parked = parked;
  }

  update() {
    while (this.sprites.length < this.parked.length) this.sprites.push(this.scene.add.image(0, 0, 'bike-parked').setOrigin(0));
    while (this.sprites.length > this.parked.length) this.sprites.pop()!.destroy();
    this.parked.forEach((v, i) => put(this.sprites[i].setTexture(`${v.kind}-parked`), v.kind, v.x, v.y));
  }
}
