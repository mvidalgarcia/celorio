import Phaser from 'phaser';
import { LAMP, TRIPLE } from '../art/streetlamp.ts';
import { TILE } from '../art/tiles.ts';
import { doorOf, type BuildingKind, type WorldMap } from '../core/map.ts';
import type { Traffic } from '../core/traffic.ts';
import { hash } from '../core/route.ts';
import { tripleLampAt } from './lamps-view.ts';
import type { Sky } from './sky.ts';

/** Over everything in the village, and below the debug drawings. */
const DEPTH = 2e5;
const HOMES = new Set<BuildingKind>(['house', 'chalet', 'terraced', 'redhouse', 'yellowhouse', 'twotone', 'cancelas', 'tabanu', 'chiki', 'market', 'kiosk', 'convent', 'church', 'hotel', 'indiana', 'villamar', 'gardenhouse', 'eaveshouse', 'cornerhouse', 'bulbhouse']);
/** What is left of each colour, in the middle of the night and at sunset. */
const NIGHT = [0.38, 0.44, 0.72];
const SUNSET = [1, 0.84, 0.68];
/** And under a covered sky, and when it pours. */
const CLOUDY = [0.88, 0.91, 0.95];
const RAINY = [0.8, 0.86, 0.94];

type Light = { image: Phaser.GameObjects.Image; x: number; y: number; strength: number };

/** A round light, in steps, like the rest of the drawing. */
function disc(scene: Phaser.Scene, key: string, radius: number, [red, green, blue]: number[]) {
  const texture = scene.textures.createCanvas(key, radius * 2, radius * 2)!;
  const steps = 12;
  for (let y = 0; y < radius * 2; y++)
    for (let x = 0; x < radius * 2; x++) {
      const near = 1 - Math.hypot(x + 0.5 - radius, y + 0.5 - radius) / radius;
      if (near <= 0) continue;
      texture.context.fillStyle = `rgba(${red},${green},${blue},${(Math.ceil(near * steps) / steps) ** 2})`;
      texture.context.fillRect(x, y, 1, 1);
    }
  texture.refresh();
}

const BEAM = { length: 72, width: 48 };
/** What the headlights light up, towards the east. */
function beam(scene: Phaser.Scene) {
  const texture = scene.textures.createCanvas('light-beam', BEAM.length, BEAM.width)!;
  for (let x = 0; x < BEAM.length; x++) {
    const [fade, half] = [1 - x / BEAM.length, 7 + (x / BEAM.length) * 17];
    for (let y = 0; y < BEAM.width; y++) {
      const edge = 1 - Math.abs(y + 0.5 - BEAM.width / 2) / half;
      if (edge <= 0) continue;
      texture.context.fillStyle = `rgba(255,236,176,${Math.round(fade * Math.min(1, edge * 2) * 12) / 12})`;
      texture.context.fillRect(x, y, 1, 1);
    }
  }
  texture.refresh();
}

/** The light of each hour of the day, with the street lamps and the houses lit at night. */
export class NightView {
  private readonly veil: Phaser.GameObjects.Rectangle;
  private readonly lights: Light[] = [];
  private readonly player: Phaser.GameObjects.Image;
  private readonly beams: Phaser.GameObjects.Image[];
  private readonly traffic: Traffic;
  private readonly outdoors: number;

  constructor(scene: Phaser.Scene, world: WorldMap, traffic: Traffic) {
    this.traffic = traffic;
    this.outdoors = world.data.outdoors * TILE;
    this.veil = scene.add.rectangle(0, 0, 1, 1, 0xffffff).setOrigin(0).setDepth(DEPTH).setBlendMode(Phaser.BlendModes.MULTIPLY);
    disc(scene, 'light-lamp', 56, [255, 196, 104]);
    disc(scene, 'light-home', 26, [255, 176, 88]);
    const light = (key: string, x: number, y: number, strength: number) => {
      const image = scene.add.image(x, y, key).setDepth(DEPTH + 1).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
      this.lights.push({ image, x, y, strength });
    };
    for (const island of world.data.islands) {
      const { x, y } = tripleLampAt(island);
      for (const dx of [-16, 16]) light('light-lamp', x * TILE + dx, y * TILE - TRIPLE.height + 10, 0.5);
    }
    for (const b of world.data.buildings) {
      if (b.kind === 'islet') for (const dx of [6, 42]) light('light-lamp', b.x * TILE + dx, (b.y + 2.5) * TILE - 40, 0.5);
      if (b.kind === 'lamp') light('light-lamp', b.x * TILE + TILE / 2 - LAMP.foot + 16, (b.y + 1) * TILE - LAMP.height + 24, 0.5);
      // Not everybody is at home
      if (!HOMES.has(b.kind) || hash(b.x, b.y) > 0.75) continue;
      const door = doorOf(b);
      light('light-home', (door.x + 0.5) * TILE, (door.y + 0.5 - (b.kind === 'twotone' ? 3 : 0)) * TILE, 0.55);
    }
    beam(scene);
    this.beams = traffic.cars.map(() => scene.add.image(0, 0, 'light-beam').setOrigin(0, 0.5).setDepth(DEPTH + 1).setBlendMode(Phaser.BlendModes.ADD).setVisible(false));
    this.player = scene.add.image(0, 0, 'light-lamp').setDepth(DEPTH + 1).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
  }

  update({ dark, golden, cloud, rain }: Sky, view: { x: number; y: number; width: number; height: number }, player: { x: number; y: number }) {
    const outside = view.y < this.outdoors;
    this.veil.setVisible(outside && dark + golden + cloud + rain > 0);
    if (this.veil.visible) {
      const [r, g, b] = [0, 1, 2].map((i) => Math.round(255 * [[dark, NIGHT], [golden, SUNSET], [cloud, CLOUDY], [rain, RAINY]].reduce((left, [much, color]) => left * (1 - (much as number) * (1 - (color as number[])[i])), 1)));
      this.veil.setFillStyle(Phaser.Display.Color.GetColor(r, g, b)).setPosition(view.x - TILE, view.y - TILE).setSize(view.width + 2 * TILE, view.height + 2 * TILE);
    }
    const lit = outside && dark > 0.3;
    for (const { image, x, y, strength } of this.lights) {
      const seen = lit && x > view.x - 60 && x < view.x + view.width + 60 && y > view.y - 60 && y < view.y + view.height + 60;
      image.setVisible(seen);
      if (seen) image.setAlpha(strength * dark);
    }
    // Headlights are also on when it rains
    const headlights = Math.max(dark > 0.3 ? 0.5 * dark : 0, rain > 0.05 ? 0.22 : 0);
    this.traffic.cars.forEach((car, i) => {
      const [x, y] = [car.x * TILE, car.y * TILE];
      const seen = outside && headlights > 0 && car.out && x > view.x - 120 && x < view.x + view.width + 120 && y > view.y - 120 && y < view.y + view.height + 120;
      this.beams[i].setVisible(seen);
      // From the front of the car on
      if (seen) this.beams[i].setPosition(x + car.dx * 20, y + car.dy * 20).setRotation(Math.atan2(car.dy, car.dx)).setAlpha(headlights);
    });
    // Just enough to find oneself
    this.player.setVisible(lit).setPosition(player.x, player.y).setAlpha(0.16 * dark);
  }
}
