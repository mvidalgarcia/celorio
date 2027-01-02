import type Phaser from 'phaser';
import { CAR, CARS, drawCar } from '../art/cars.ts';
import { DIRECTIONS } from '../art/character.ts';
import { TILE } from '../art/tiles.ts';
import { DELTA } from '../core/actor.ts';
import type { Car, Traffic } from '../core/traffic.ts';
import { say, stayOnScreen } from './bubble.ts';

/** Seconds a driver waits before using the horn, and between one time and the next. */
const PATIENCE = 2.5;

/** On a slanting street, how much it is turned from the nearest of the four directions. */
function slant(car: Car): number {
  const d = DELTA[car.facing];
  const turn = Math.atan2(d.x * car.dy - d.y * car.dx, d.x * car.dx + d.y * car.dy);
  return Math.abs(turn) < 0.01 ? 0 : turn;
}

/** Draws the cars, and their horn when somebody is in the way. */
export class TrafficView {
  private readonly cars: { image: Phaser.GameObjects.Image; label: HTMLElement; beeps: number }[];
  private readonly traffic: Traffic;
  private readonly onHorn: (car: Car, twice: boolean) => void;

  constructor(scene: Phaser.Scene, traffic: Traffic, onHorn: (car: Car, twice: boolean) => void) {
    this.onHorn = onHorn;
    this.traffic = traffic;
    const texture = scene.textures.createCanvas('cars', CAR.width * DIRECTIONS.length, CAR.height * CARS.length)!;
    CARS.forEach((model, row) =>
      DIRECTIONS.forEach((dir, i) => {
        drawCar(texture.context, i * CAR.width, row * CAR.height, dir, model);
        texture.add(`${row}-${dir}`, 0, i * CAR.width, row * CAR.height, CAR.width, CAR.height);
      }),
    );
    texture.refresh();
    const layer = document.getElementById('names')!;
    this.cars = traffic.cars.map(() => {
      const label = document.createElement('div');
      layer.append(label);
      return { image: scene.add.image(0, 0, 'cars'), label, beeps: 0 };
    });
  }

  update(view: { x: number; y: number; width: number; height: number }, zoom: number) {
    this.traffic.cars.forEach((car, i) => {
      const shown = this.cars[i];
      const [x, y] = [Math.round(car.x * TILE - CAR.width / 2), Math.round(car.y * TILE - CAR.height / 2)];
      const near = car.out && x < view.x + view.width && x + CAR.width > view.x && y < view.y + view.height && y + CAR.height > view.y;
      shown.image.setVisible(near);
      shown.label.hidden = !near;
      if (!near) return;
      const upright = car.facing === 'up' || car.facing === 'down';
      shown.image.setFrame(`${car.id % CARS.length}-${car.facing}`).setPosition(x + CAR.width / 2, y + CAR.height / 2).setRotation(slant(car)).setDepth(car.y + (upright ? 1 : 0.5));
      const beeps = Math.floor(car.waiting / PATIENCE);
      if (beeps > shown.beeps) {
        const twice = beeps % 2 === 0;
        say(shown.label, twice ? '¡Pi, piiii!' : '¡Piiii!');
        this.onHorn(car, twice);
      }
      shown.beeps = beeps;
      stayOnScreen(shown.label, Math.round((car.x * TILE - view.x) * zoom), Math.round((y - view.y + 4) * zoom));
    });
  }
}
