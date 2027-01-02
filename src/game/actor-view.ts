import type { Direction } from '../core/actor.ts';
import type Phaser from 'phaser';
import { CHARACTER, DIRECTIONS, drawCharacter, FRAMES, LOOKS } from '../art/character.ts';
import { drawParkedBoard, drawSurfer, SURF_SIZE, type SurfPose } from '../art/surf.ts';
import { drawSwimmer, SWIM_SIZE } from '../art/swim.ts';
import { TILE } from '../art/tiles.ts';
import { drawVehicle, VEHICLE_SIZE } from '../art/vehicles.ts';
import type { Actor } from '../core/actor.ts';
import type { Fleet, Travel } from '../core/fleet.ts';
import { addUmbrella, holdUmbrella } from './umbrella.ts';

/** What is drawn: with a surfboard it depends on what is being done with it. */
type Pose = Exclude<Travel, 'surf'> | SurfPose | 'swim' | 'motor';

const SIZE: Record<Pose, { width: number; height: number }> = {
  foot: CHARACTER, ...VEHICLE_SIZE, carry: SURF_SIZE, paddle: SURF_SIZE, ride: SURF_SIZE, swim: SWIM_SIZE,
};
const POSES = Object.keys(SIZE) as Pose[];
/** Pixels the drawing extends below its tile. */
const BELOW: Record<Pose, number> = { foot: -1, bike: 0, boat: 9, motor: 9, carry: 4, paddle: 4, ride: 4, swim: 3 };

/** Textures of a character with that look; created the first time they are needed. */
function createLook(scene: Phaser.Scene, look: number) {
  const colors = LOOKS[look];
  for (const travel of POSES) {
    if (scene.textures.exists(`${travel}-${look}`)) continue;
    const { width, height } = SIZE[travel];
    const texture = scene.textures.createCanvas(`${travel}-${look}`, width * FRAMES, height * DIRECTIONS.length)!;
    DIRECTIONS.forEach((dir, row) => {
      for (let f = 0; f < FRAMES; f++) {
        if (travel === 'foot') drawCharacter(texture.context, f * width, row * height, dir, f, colors);
        else if (travel === 'bike' || travel === 'boat' || travel === 'motor') drawVehicle(texture.context, travel, f * width, row * height, dir, f, colors);
        else if (travel === 'swim') drawSwimmer(texture.context, f * width, row * height, dir, f, colors);
        else drawSurfer(texture.context, travel, f * width, row * height, dir, f, colors);
        texture.add(`${dir}-${f}`, 0, f * width, row * height, width, height);
      }
    });
    texture.refresh();
  }
}

function createParked(scene: Phaser.Scene) {
  const board = scene.textures.createCanvas('surf-parked', SURF_SIZE.width, SURF_SIZE.height)!;
  drawParkedBoard(board.context, 0, 0);
  board.refresh();
  for (const kind of ['bike', 'boat', 'motor'] as const) {
    const { width, height } = VEHICLE_SIZE[kind];
    const texture = scene.textures.createCanvas(`${kind}-parked`, width, height)!;
    drawVehicle(texture.context, kind, 0, 0, 'left', kind === 'bike' ? -1 : 0, null);
    texture.refresh();
  }
}

function put(sprite: Phaser.GameObjects.Image, travel: Pose, x: number, y: number) {
  const { width, height } = SIZE[travel];
  sprite.setPosition(Math.round(x * TILE + (TILE - width) / 2), Math.round(y * TILE) + TILE - height + BELOW[travel]);
  sprite.setDepth(1 + y);
}

function poseOf(actor: Actor): Pose {
  if (actor.swimming) return 'swim';
  if (actor.travel === 'boat' && actor.motor) return 'motor';
  if (actor.travel !== 'surf') return actor.travel;
  return actor.wave ? 'ride' : actor.afloat ? 'paddle' : 'carry';
}

/** Where each passenger sits in the boat's frame, and how much of them shows: stern, bow and one more. */
const SEATS: Record<Direction, [number, number, number][]> = {
  left: [[22, 5, 15], [2, 5, 15], [17, 7, 14]],
  right: [[2, 5, 15], [22, 5, 15], [7, 7, 14]],
  up: [[12, 15, 14], [12, 0, 9], [4, 11, 11]],
  down: [[12, 0, 9], [12, 15, 14], [20, 11, 11]],
};

/** Draws an Actor. One per character on screen. */
export class ActorView {
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly umbrella: Phaser.GameObjects.Image;
  private readonly actor: Actor;
  private readonly scene: Phaser.Scene;
  private look = 0;

  constructor(scene: Phaser.Scene, actor: Actor, look = 0) {
    this.scene = scene;
    this.actor = actor;
    this.wear(look);
    this.sprite = scene.add.image(0, 0, `foot-${this.look}`, 'down-0').setOrigin(0);
    this.umbrella = addUmbrella(scene, look + 2);
    this.update();
  }

  wear(look: number) {
    this.look = look % LOOKS.length;
    createLook(this.scene, this.look);
  }

  destroy() {
    this.sprite.destroy();
    this.umbrella.destroy();
  }

  /** Is the umbrella open? */
  get covered() {
    return this.umbrella.visible;
  }

  /** Centre of the character in world pixels. */
  get center() {
    const { x, y } = this.actor.position;
    return { x: Math.round(x * TILE) + TILE / 2, y: Math.round(y * TILE) + TILE / 2 };
  }

  /** A passenger: head and shoulders, at their place in somebody else's boat. */
  private sit() {
    const { facing, position, seat } = this.actor;
    const [x, y, rows] = SEATS[facing][seat - 1];
    this.sprite.setTexture(`foot-${this.look}`, `${facing}-0`).setCrop(0, 0, CHARACTER.width, rows);
    // The frame of the boat, as `put` places it
    const left = Math.round(position.x * TILE) + (TILE - VEHICLE_SIZE.boat.width) / 2;
    const top = Math.round(position.y * TILE) + TILE - VEHICLE_SIZE.boat.height + BELOW.boat;
    this.sprite.setPosition(left + x, top + y).setDepth(1 + position.y + 0.02 + y / 10000);
    this.umbrella.setVisible(false);
  }

  /** On foot, and only then, an umbrella opens when it rains. */
  update(raining = false) {
    const { facing, moving, progress, steps, position } = this.actor;
    if (this.actor.seat) return this.sit();
    this.sprite.setCrop();
    const travel = poseOf(this.actor);
    put(this.sprite, travel, position.x, position.y + 0.01); // in front of anything parked on its tile
    // Bike and boat change pose every few tiles: they move faster than feet.
    const frame = travel === 'foot' || travel === 'carry' ? (moving && progress < 0.6 ? 1 + (steps % 2) : 0) : moving ? 1 + ((steps >> 1) % 2) : 0;
    this.sprite.setTexture(`${travel}-${this.look}`, `${facing}-${frame}`);
    this.umbrella.setVisible(raining && travel === 'foot');
    if (this.covered) holdUmbrella(this.umbrella, Math.round(position.x * TILE), Math.round(position.y * TILE), position.y);
  }
}

/** Draws the parked bikes, boats and surfboards. */
export class FleetView {
  private readonly sprites: Phaser.GameObjects.Image[] = [];
  private readonly scene: Phaser.Scene;
  private readonly fleet: Fleet;

  constructor(scene: Phaser.Scene, fleet: Fleet) {
    this.scene = scene;
    this.fleet = fleet;
    createParked(scene);
  }

  update() {
    const { parked } = this.fleet;
    while (this.sprites.length < parked.length) this.sprites.push(this.scene.add.image(0, 0, 'bike-parked').setOrigin(0));
    while (this.sprites.length > parked.length) this.sprites.pop()!.destroy();
    parked.forEach((v, i) => put(this.sprites[i].setTexture(`${v.motor ? 'motor' : v.kind}-parked`), v.kind === 'surf' ? 'carry' : v.kind, v.x, v.y));
  }
}
