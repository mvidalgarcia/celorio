import Phaser from 'phaser';
import { drawRain, drawSnow, drawSplash, FALL, SPLASH } from '../art/weather.ts';
import { TILE } from '../art/tiles.ts';
import type { WorldMap } from '../core/map.ts';
import { hash } from '../core/route.ts';
import { slant } from '../core/weather.ts';
import type { Sky } from './sky.ts';

/** In front of the veil of the night. */
const DEPTH = 2e5 + 2;
const SPLASHES = 70;
const SPLASH_MS = 330;
/** A flash of lightning may come every so often. */
const FLASH_EVERY_MS = 7000;
const FLASH_MS = 420;

/** What falls from the sky, the fog and the lightning. */
export class WeatherView {
  private readonly layers: { texture: Phaser.Textures.CanvasTexture; sprite: Phaser.GameObjects.TileSprite; near: boolean; x: number; y: number }[];
  private readonly splashes: { image: Phaser.GameObjects.Image; life: number; dry: boolean }[];
  private readonly fog: Phaser.GameObjects.Rectangle;
  private readonly flash: Phaser.GameObjects.Rectangle;
  private readonly calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly world: WorldMap;
  private drawn = '';

  constructor(scene: Phaser.Scene, world: WorldMap) {
    this.world = world;
    this.layers = [false, true].map((near) => {
      const key = near ? 'fall-near' : 'fall-far';
      const texture = scene.textures.createCanvas(key, FALL, FALL)!;
      const sprite = scene.add.tileSprite(0, 0, FALL, FALL, key).setOrigin(0).setDepth(DEPTH).setVisible(false);
      return { texture, sprite, near, x: 0, y: 0 };
    });
    const splash = scene.textures.createCanvas('splash', SPLASH.width * SPLASH.frames, SPLASH.height)!;
    for (let f = 0; f < SPLASH.frames; f++) {
      drawSplash(splash.context, f * SPLASH.width, f);
      splash.add(f, 0, f * SPLASH.width, 0, SPLASH.width, SPLASH.height);
    }
    splash.refresh();
    this.splashes = Array.from({ length: SPLASHES }, () => ({ image: scene.add.image(0, 0, 'splash', 0).setDepth(0.6).setVisible(false), life: -1, dry: true }));
    const cover = (color: number) => scene.add.rectangle(0, 0, 1, 1, color).setOrigin(0).setDepth(DEPTH + 1).setVisible(false);
    this.fog = cover(0xdce4e8);
    this.flash = cover(0xf0f4ff);
  }

  update(sky: Sky, now: number, time: number, seconds: number, view: { x: number; y: number; width: number; height: number }) {
    const outside = view.y < this.world.data.outdoors * TILE;
    const falling = outside && sky.rain > 0;
    const { snow } = sky.weather;
    const lean = snow ? slant(sky.weather) * 1.5 : slant(sky.weather);
    const [left, top] = [Math.floor(view.x) - 2, Math.floor(view.y) - 2];
    const [wide, high] = [Math.ceil(view.width) + 4, Math.ceil(view.height) + 4];
    if (falling) {
      const thick = Math.round(sky.rain * 10) / 10;
      const look = `${snow} ${thick} ${lean.toFixed(2)}`;
      if (look !== this.drawn) {
        this.drawn = look;
        for (const { texture, near } of this.layers) {
          if (snow) drawSnow(texture.context, thick, near);
          else drawRain(texture.context, thick, lean, near);
          texture.refresh();
        }
      }
    }
    for (const layer of this.layers) {
      layer.sprite.setVisible(falling);
      if (!falling) continue;
      const fallen = (snow ? (layer.near ? 42 : 28) : layer.near ? 430 : 320) * seconds;
      layer.y = (layer.y + fallen) % FALL;
      layer.x = (layer.x + fallen * lean) % FALL;
      // It belongs to the village, not to the screen: walking does not drag it along
      layer.sprite
        .setPosition(left, top)
        .setSize(wide, high)
        .setTilePosition(Math.floor((left % FALL) - layer.x), Math.floor((top % FALL) - layer.y))
        .setAlpha(Math.min(1, 0.35 + sky.rain * 0.5) * (layer.near ? 1 : 0.6) * (1 - 0.45 * sky.dark));
    }

    const shown = falling && !snow ? Math.round(SPLASHES * sky.rain) : 0;
    this.splashes.forEach((s, i) => {
      if (i >= shown) return void s.image.setVisible(false);
      const age = time / SPLASH_MS + i * 0.37;
      const life = Math.floor(age);
      if (life !== s.life) {
        s.life = life;
        const [x, y] = [Math.floor(view.x + hash(i, life) * view.width), Math.floor(view.y + hash(life, i + 500) * view.height)];
        s.image.setPosition(x, y);
        s.dry = this.world.buildingIndex(Math.floor(x / TILE), Math.floor(y / TILE)) >= 0;
      }
      s.image.setVisible(!s.dry).setFrame(Math.floor((age - life) * SPLASH.frames));
    });

    const over = (cover: Phaser.GameObjects.Rectangle, alpha: number) => {
      cover.setVisible(outside && alpha > 0.004);
      if (cover.visible) cover.setPosition(left, top).setSize(wide, high).setAlpha(alpha);
    };
    over(this.fog, sky.fog * 0.42 * (1 - 0.6 * sky.dark));
    // By the server's clock, so that everybody sees the same lightning
    const since = now % FLASH_EVERY_MS;
    const strikes = sky.weather.storm && !this.calm.matches && since < FLASH_MS && hash(Math.floor(now / FLASH_EVERY_MS), 9) < 0.5;
    over(this.flash, strikes ? 0.4 * (1 - since / FLASH_MS) : 0);
  }
}
